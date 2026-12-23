import { AUTH_FIELDS, AUTH_PATHS } from './authPaths.js'
import { ApiError, isIpBlocked } from './errors.js'
import { sendJson } from './http.js'
import { readTokenClaims } from '../auth/roles.js'

const REFRESH_LOCK = 'hb-admin-token-refresh'

/**
 * Access 토큰을 메모리에만 들고 요청에 붙이는 클라이언트를 만듭니다. storage·URL에는 남기지 않습니다.
 * 재발급은 401을 받았을 때와 새로고침 직후에만 합니다(주기적으로 갱신하면 30분 무활동 만료가 무력해집니다).
 */
export function createApiClient({ fetchImpl, locks, onToken = () => {}, onSessionExpired = () => {}, onIpBlocked = () => {} }) {
  let accessToken = null
  // 로그아웃·재로그인 뒤에 늦게 도착한 재발급 결과가 토큰을 되살리지 않게 세대를 셉니다.
  let epoch = 0
  // { epoch, promise }. 이전 세대의 재발급은 새 호출이 함께 기다리지 않습니다.
  let refreshing = null
  let lastSubject = ''

  function acceptToken(token) {
    accessToken = token
    lastSubject = readTokenClaims(token).subject || lastSubject
    onToken(token)
  }

  function setToken(token) {
    epoch += 1
    if (token) acceptToken(token)
    else accessToken = null
  }

  async function send(path, options) {
    try {
      return await sendJson(fetchImpl, path, options)
    } catch (error) {
      if (isIpBlocked(error)) onIpBlocked()
      throw error
    }
  }

  async function requestNewToken() {
    const startedAt = epoch
    const { data } = await send(AUTH_PATHS.refresh, { method: 'POST' })
    const token = data?.[AUTH_FIELDS.accessToken]
    if (!token) throw new ApiError('로그인 정보를 확인하지 못했어요.', { code: 'INVALID_RESPONSE' })
    if (startedAt !== epoch) return accessToken
    // 다른 탭이 다른 계정으로 로그인해 쿠키가 바뀐 경우도 세션이 바뀐 것으로 봅니다.
    const { subject } = readTokenClaims(token)
    if (lastSubject && subject && subject !== lastSubject) epoch += 1
    acceptToken(token)
    return token
  }

  // Refresh 토큰은 한 번 쓰면 바뀌므로 이 탭 안에서는 하나의 요청만, 탭 사이에서는 잠금으로 차례대로 보냅니다.
  function refresh() {
    if (refreshing?.epoch !== epoch) {
      const startedAt = epoch
      const entry = { epoch: startedAt }
      const run = () => requestNewToken()
      entry.promise = (locks ? locks.request(REFRESH_LOCK, run) : run())
        .catch(error => {
          if (error.status === 401 && startedAt === epoch) {
            accessToken = null
            onSessionExpired()
          }
          throw error
        })
        .finally(() => {
          if (refreshing === entry) refreshing = null
        })
      refreshing = entry
    }
    return refreshing.promise
  }

  // 로그인한 운영자 API. 401이면 한 번만 재발급해 다시 보냅니다.
  // 기다리는 사이 세션이 바뀌면 보내지 않습니다(다른 계정 토큰으로 쓰기를 보내지 않게).
  async function request(path, options = {}) {
    const startedAt = epoch
    const assertSameSession = () => {
      if (epoch !== startedAt) {
        throw new ApiError('로그인 정보가 바뀌어 요청을 보내지 않았어요. 화면을 확인한 뒤 다시 시도해 주세요.', {
          code: 'SESSION_CHANGED',
        })
      }
    }
    if (refreshing?.epoch === epoch) await refreshing.promise
    assertSameSession()
    if (!accessToken) await refresh()
    assertSameSession()
    const usedToken = accessToken
    try {
      return await send(path, { ...options, token: usedToken })
    } catch (error) {
      if (error.status !== 401) throw error
      assertSameSession()
      // 그 사이 다른 요청이 이미 재발급했으면 다시 재발급하지 않습니다.
      if (accessToken === usedToken || !accessToken) await refresh()
      assertSameSession()
      return send(path, { ...options, token: accessToken })
    }
  }

  return {
    request,
    refresh,
    setToken,
    // 공개 API: Authorization과 쿠키를 보내지 않습니다.
    publicGet: (path, query) => send(path, { query, credentials: 'omit' }),
    // 로그인·OTP: 토큰이 없고, 401이어도 재발급하지 않습니다.
    authPost: (path, body) => send(path, { method: 'POST', body }),
    hasToken: () => !!accessToken,
  }
}
