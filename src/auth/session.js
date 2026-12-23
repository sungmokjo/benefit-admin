import { client, setClientListeners } from '../api/client.js'
import { AUTH_FIELDS, AUTH_PATHS, MFA_TTL_SECONDS } from '../api/authPaths.js'
import { ApiError, isIpBlocked } from '../api/errors.js'
import { readTokenClaims } from './roles.js'

// status: restoring(쿠키로 로그인 확인 중) | anonymous | authed | ipBlocked | unavailable(확인 실패)
let state = { status: 'restoring', user: null, reason: null }
// mfaToken과 OTP 비밀 값은 메모리에만 둡니다. 새로고침하면 비밀번호부터 다시 합니다.
let pending = null
let loginRedirect = null
const listeners = new Set()
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('hb-admin-session') : null

function setState(next) {
  state = { ...state, ...next }
  listeners.forEach(listener => listener())
}

export const session = {
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getState: () => state,
  getPending: () => pending,
  getRedirect: () => pending?.redirect ?? loginRedirect,
}

setClientListeners({
  token(token) {
    setState({ status: 'authed', user: readTokenClaims(token), reason: null })
  },
  expired() {
    // 로그인해 쓰던 중이면 화면(작성 중인 글)을 남긴 채 다시 로그인하게 합니다.
    if (state.status === 'authed' || state.status === 'expired') setState({ status: 'expired' })
    else setState({ status: 'anonymous', user: null, reason: null })
  },
  ipBlocked() {
    pending = null
    setState({ status: 'ipBlocked' })
  },
})

// 새로고침 직후 Refresh 쿠키로 로그인을 이어 갑니다.
export async function restoreSession() {
  // 만료 상태에서는 화면을 내리지 않고 조용히 확인합니다.
  if (state.status !== 'expired') setState({ status: 'restoring' })
  try {
    await client.refresh()
  } catch (error) {
    // 그사이 다른 경로로 상태가 정해졌으면 덮어쓰지 않습니다.
    if (isIpBlocked(error) || error.status === 401 || state.status !== 'restoring') return
    // 서버에 닿지 못한 것과 로그아웃 상태를 구분합니다.
    if (error.status === 403) setState({ status: 'anonymous', user: null })
    else setState({ status: 'unavailable', user: null })
  }
}

export async function login(email, password, redirect) {
  const { data } = await client.authPost(AUTH_PATHS.login, { email, password })
  const mfaToken = data?.[AUTH_FIELDS.mfaToken]
  if (!mfaToken) throw new ApiError('로그인 응답을 읽지 못했어요.', { code: 'INVALID_RESPONSE' })
  pending = {
    mfaToken,
    redirect,
    needsSetup: data[AUTH_FIELDS.otpSetupRequired] === true,
    expiresAt: Date.now() + MFA_TTL_SECONDS * 1000,
    setup: null,
  }
  return pending
}

export async function loadOtpSetup() {
  const current = pending
  if (!current) return null
  // mfaToken이 1회용이라 화면을 다시 열어도 등록 요청을 한 번만 보냅니다.
  current.setup ??= client
    .authPost(AUTH_PATHS.otpSetup, { [AUTH_FIELDS.mfaToken]: current.mfaToken })
    .then(({ data }) => ({ secret: data?.[AUTH_FIELDS.otpSecret] ?? '', uri: data?.[AUTH_FIELDS.otpUri] ?? '' }))
    .catch(error => {
      current.setup = null
      throw error
    })
  return current.setup
}

export async function verifyOtp(code) {
  if (!pending) return null
  const { data } = await client.authPost(AUTH_PATHS.otpVerify, {
    [AUTH_FIELDS.mfaToken]: pending.mfaToken,
    [AUTH_FIELDS.otpCode]: code,
  })
  const token = data?.[AUTH_FIELDS.accessToken]
  if (!token) throw new ApiError('로그인 응답을 읽지 못했어요.', { code: 'INVALID_RESPONSE' })
  const claims = readTokenClaims(token)
  // 로그인이 끝나면 mfaToken과 OTP 비밀 값을 바로 버립니다.
  loginRedirect = pending.redirect
  pending = null
  client.setToken(token)
  channel?.postMessage({ type: 'signed-in', subject: claims.subject })
  return { redirect: loginRedirect, roles: claims.roles }
}

export function clearPending() {
  pending = null
}

function endSession(reason = 'logout') {
  pending = null
  loginRedirect = null
  client.setToken(null)
  setState({ status: 'anonymous', user: null, reason })
}

// 다시 로그인하지 않고 로그인 화면으로 나갑니다.
export function leaveExpired() {
  endSession('expired')
}

// 서버가 세션을 끝낸 것을 확인한 뒤에만 로그아웃 상태로 바꿉니다. 실패하면 예외를 던집니다.
export async function logout() {
  try {
    await client.request(AUTH_PATHS.logout, { method: 'POST' })
  } catch (error) {
    if (error.status !== 401) throw error
  }
  endSession()
  channel?.postMessage({ type: 'signed-out' })
}

// 다른 탭에서 로그아웃하거나 다른 계정으로 로그인하면 이 탭의 토큰도 버립니다.
channel?.addEventListener('message', event => {
  const { type, subject } = event.data ?? {}
  if (type === 'signed-out') endSession()
  if (type === 'signed-in' && (subject !== state.user?.subject || state.status === 'expired')) {
    client.setToken(null)
    restoreSession()
  }
})
