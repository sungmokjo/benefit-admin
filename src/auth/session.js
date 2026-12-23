import { client, setClientListeners } from '../api/client.js'
import { AUTH_PATHS } from '../api/authPaths.js'
import { ApiError } from '../api/errors.js'
import { clearDrafts } from '../lib/draftStore.js'
import { clearActivity, isIdle, markActive } from './idle.js'
import { isCallbackPath } from './oauthFlow.js'
import { isAdminRole, readTokenClaims } from './roles.js'

// status: restoring(쿠키로 로그인 확인 중) | anonymous | authed | expired | unavailable(확인 실패)
let state = { status: 'restoring', user: null, reason: null }
const listeners = new Set()
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('hb-admin-session') : null
// Node(테스트)에서 채널이 프로세스를 붙잡지 않게 합니다. 브라우저에는 없는 함수입니다.
channel?.unref?.()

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
}

// 토큰에는 이름이 없어 계정 API로 채웁니다. 실패해도 로그인은 유지합니다.
async function loadName(subject) {
  try {
    const { data } = await client.request(AUTH_PATHS.account)
    if (state.user?.subject === subject && String(data?.userId) === subject) {
      setState({ user: { ...state.user, name: data.name ?? '' } })
    }
  } catch {
    // 화면에는 '운영자'로 보입니다.
  }
}

// 유휴 로그아웃 중에 새로 받은 토큰으로 화면을 다시 열지 않습니다.
let isEndingIdle = false

setClientListeners({
  token(token) {
    if (isEndingIdle) return
    const { subject, role } = readTokenClaims(token)
    const name = state.user?.subject === subject ? state.user.name : ''
    setState({ status: 'authed', user: { subject, role, name }, reason: null })
    if (!name) loadName(subject)
  },
  expired() {
    // 로그인해 쓰던 중이면 화면을 가리고 다시 로그인하게 합니다.
    if (state.status === 'authed' || state.status === 'expired') setState({ status: 'expired' })
    else setState({ status: 'anonymous', user: null, reason: null })
  },
  roleDenied() {
    clearDrafts()
    setState({ status: 'anonymous', user: null, reason: 'notAdmin' })
  },
})

// 새로고침 직후 Refresh 쿠키로 로그인을 이어 갑니다.
export async function restoreSession() {
  // 창을 닫았다가 30분 뒤에 다시 연 경우도 로그인을 잇지 않습니다.
  if (isIdle()) return idleLogout()
  // 만료 상태에서는 화면을 내리지 않고 조용히 확인합니다.
  if (state.status !== 'expired') setState({ status: 'restoring' })
  try {
    await client.refresh()
  } catch (error) {
    // 그사이 다른 경로로 상태가 정해졌으면 덮어쓰지 않습니다.
    if (error.status === 401 || state.status !== 'restoring') return
    // 서버에 닿지 못한 것과 로그아웃 상태를 구분합니다.
    if (error.status === 403) setState({ status: 'anonymous', user: null })
    else setState({ status: 'unavailable', user: null })
  }
}

// 재발급과 겹치지 않게 잠금 안에서, 준 토큰으로만 보냅니다. 잠금 안에서 client.request를 부르면 교착됩니다.
function sendLogout(token) {
  return client.exclusive(() => client.authPost(AUTH_PATHS.logout, undefined, token))
}

// 운영자가 아닌 계정의 로그인은 토큰을 저장하지 않고 바로 로그아웃합니다. 성공 여부를 돌려줍니다.
async function rejectLogin(token) {
  // 쿠키가 이 계정 것으로 바뀌었으므로 이전 토큰도 버립니다.
  client.setToken(null)
  try {
    // 이미 잠금 안이라 sendLogout을 쓰지 않습니다.
    await client.authPost(AUTH_PATHS.logout, undefined, token)
    return true
  } catch {
    return false
  }
}

// 인가 코드로 로그인합니다. 결과: admin | notAdmin | signupRequired. 요청 실패는 예외로 알립니다.
export function completeSocialLogin({ provider, authorizationCode, redirectUri, state: oauthState }) {
  // 로그인 응답이 쿠키를 바꾸므로 재발급과 같은 잠금 안에서 보냅니다.
  return client.exclusive(async () => {
    const { data } = await client.authPost(AUTH_PATHS.social(provider), {
      authorizationCode, redirectUri, state: oauthState,
    })
    // 가입은 받지 않으므로 signupToken을 저장하지 않습니다.
    if (data?.signupRequired) return { outcome: 'signupRequired' }
    const token = data?.accessToken
    if (!token) throw new ApiError('로그인 응답을 읽지 못했어요.', { code: 'INVALID_RESPONSE' })
    const claims = readTokenClaims(token)
    if (!isAdminRole(data.role) || !isAdminRole(claims.role)) {
      return { outcome: 'notAdmin', isLoggedOut: await rejectLogin(token) }
    }
    markActive()
    client.setToken(token)
    channel?.postMessage({ type: 'signed-in', subject: claims.subject })
    return { outcome: 'admin' }
  })
}

function endSession(reason) {
  client.setToken(null)
  setState({ status: 'anonymous', user: null, reason })
}

// 다시 로그인하지 않고 로그인 화면으로 나갑니다. 초안은 같은 계정으로 돌아올 때를 위해 남깁니다.
export function leaveExpired() {
  endSession('expired')
}

// 서버 세션이 끝난 것을 확인하면 돌아오고, 확인하지 못하면 던집니다.
async function endServerSession() {
  const startedAt = client.mark()
  const assertSameSession = () => {
    if (client.mark() !== startedAt) {
      throw new ApiError('로그인 정보가 바뀌어 로그아웃을 보내지 않았어요. 화면을 확인한 뒤 다시 시도해 주세요.', { code: 'SESSION_CHANGED' })
    }
  }
  // 재발급이 401이면 쿠키가 이미 무효라 세션이 끝난 것입니다.
  async function renew() {
    try {
      await client.refresh()
    } catch (error) {
      if (error.status === 401) return false
      throw error
    }
    assertSameSession()
    return true
  }
  const attempt = () => client.exclusive(() => {
    assertSameSession()
    return client.authPost(AUTH_PATHS.logout, undefined, client.getToken())
  })

  if (!client.getToken() && !(await renew())) return
  try {
    await attempt()
  } catch (error) {
    if (error.status !== 401) throw error
    // 토큰만 거절됐을 수 있어 한 번만 새로 받아 다시 보냅니다.
    if (await renew()) await attempt()
  }
}

// 서버가 세션을 끝낸 것을 확인한 뒤에만 로그아웃 상태로 바꿉니다. 실패하면 예외를 던집니다.
export async function logout() {
  let reason = 'logout'
  try {
    await endServerSession()
  } catch (error) {
    if (error.code !== 'NOT_ADMIN') throw error
    // 쿠키가 운영자가 아닌 계정의 것이었습니다. 화면은 이미 닫혔고, 그 계정의 세션도 끝냅니다.
    reason = await sendLogout(error.token).then(() => 'logout', () => 'logoutFailed')
  }
  clearDrafts()
  clearActivity()
  endSession(reason)
  channel?.postMessage({ type: 'signed-out' })
}

// 30분 동안 조작이 없을 때의 로그아웃입니다. 화면부터 닫고, 작성 중인 글은 남깁니다.
export async function idleLogout() {
  if (isEndingIdle) return
  isEndingIdle = true
  setState({ status: 'restoring', user: null, reason: null })
  let reason = 'idle'
  try {
    await endServerSession()
  } catch (error) {
    if (error.code === 'SESSION_CHANGED') {
      // 그 사이 다른 탭이 로그인했거나 로그아웃했습니다.
      isEndingIdle = false
      if (!isIdle()) return restoreSession()
    } else if (error.code === 'NOT_ADMIN') {
      reason = await sendLogout(error.token).then(() => 'idle', () => 'idleFailed')
    } else reason = 'idleFailed'
  }
  isEndingIdle = false
  // 서버 로그아웃에 실패하면 기록을 남겨, 다음에 열 때 다시 로그아웃합니다.
  if (reason === 'idle') clearActivity()
  endSession(reason)
  channel?.postMessage({ type: 'idle-out', reason })
}

// 다른 탭에서 로그아웃하거나 다른 계정으로 로그인하면 이 탭의 토큰도 버립니다.
channel?.addEventListener('message', event => {
  const { type, subject, reason } = event.data ?? {}
  if (type === 'idle-out') endSession(reason)
  if (type === 'signed-out') {
    clearDrafts()
    endSession('logout')
  }
  // 콜백 탭은 자기 로그인을 처리 중이라 재발급을 겹쳐 보내지 않습니다.
  const isCallbackTab = typeof window !== 'undefined' && isCallbackPath(window.location.pathname)
  if (type === 'signed-in' && !isCallbackTab && (subject !== state.user?.subject || state.status === 'expired')) {
    client.setToken(null)
    restoreSession()
  }
})
