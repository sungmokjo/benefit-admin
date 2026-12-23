import { AUTH_PATHS } from './authPaths.js'
import { ApiError } from './errors.js'
import { sendJson } from './http.js'
import { isAdminRole, readTokenClaims } from '../auth/roles.js'

const REFRESH_LOCK = 'hb-admin-token-refresh'

/**
 * Access 토큰을 메모리에만 들고 요청에 붙이는 클라이언트를 만듭니다. storage·URL에는 남기지 않습니다.
 * 재발급은 401 TOKEN_EXPIRED를 받았을 때와 새로고침 직후에만 합니다.
 * 서버는 같은 Refresh 토큰이 두 번 오면 모든 로그인을 끊으므로, 재발급·로그인은 한 번에 하나만 보냅니다.
 */
export function createApiClient({ fetchImpl, locks, onToken = () => {}, onSessionExpired = () => {}, onRoleDenied = () => {} }) {
  let accessToken = null
  // 로그아웃·재로그인 뒤에 늦게 도착한 재발급 결과가 토큰을 되살리지 않게 세대를 셉니다.
  let epoch = 0
  // { epoch, promise }. 이전 세대의 재발급 결과는 새 호출이 쓰지 않습니다.
  let refreshing = null
  let lockQueue = Promise.resolve()
  let lastSubject = ''

  // 쿠키를 바꾸는 요청(재발급·로그인)을 탭 안·탭 사이에서 차례대로 보냅니다.
  function exclusive(run) {
    if (locks) return locks.request(REFRESH_LOCK, run)
    const result = lockQueue.then(run)
    lockQueue = result.catch(() => {})
    return result
  }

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

  function send(path, options) {
    return sendJson(fetchImpl, path, options)
  }

  async function requestNewToken(startedAt) {
    // 차례를 기다리는 사이 세션이 바뀌었으면 보내지 않습니다.
    if (startedAt !== epoch) return accessToken
    const { data } = await send(AUTH_PATHS.refresh, { method: 'POST' })
    const token = data?.accessToken
    if (!token) throw new ApiError('로그인 정보를 확인하지 못했어요.', { code: 'INVALID_RESPONSE' })
    if (startedAt !== epoch) return accessToken
    const { subject, role } = readTokenClaims(token)
    if (!isAdminRole(role)) {
      setToken(null)
      onRoleDenied()
      const denied = new ApiError('운영자 권한이 없는 계정이에요.', { status: 403, code: 'NOT_ADMIN' })
      // 사용자가 로그아웃 중이면 이 토큰으로 서버 로그아웃을 합니다. 로그에 찍히지 않게 열거되지 않게 둡니다.
      Object.defineProperty(denied, 'token', { value: token })
      throw denied
    }
    // 다른 탭이 다른 계정으로 로그인해 쿠키가 바뀐 경우도 세션이 바뀐 것으로 봅니다.
    if (lastSubject && subject && subject !== lastSubject) epoch += 1
    acceptToken(token)
    return token
  }

  function refresh() {
    if (refreshing?.epoch !== epoch) {
      const startedAt = epoch
      const entry = { epoch: startedAt }
      entry.promise = exclusive(() => requestNewToken(startedAt))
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

  // 로그인한 운영자 API. 401 TOKEN_EXPIRED면 한 번만 재발급해 다시 보냅니다.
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
      if (error.status !== 401 || error.code !== 'TOKEN_EXPIRED') throw error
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
    exclusive,
    getToken: () => accessToken,
    // 로그인·로그아웃·계정 전환이 일어나면 값이 바뀝니다.
    mark: () => epoch,
    // 공개 API: Authorization과 쿠키를 보내지 않습니다.
    publicGet: (path, query) => send(path, { query, credentials: 'omit' }),
    // 로그인처럼 재발급을 거치면 안 되는 요청. token을 주면 그 토큰만 붙이고 저장하지 않습니다.
    authPost: (path, body, token) => send(path, { method: 'POST', body, token }),
    hasToken: () => !!accessToken,
  }
}
