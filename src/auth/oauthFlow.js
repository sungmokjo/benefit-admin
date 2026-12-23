// 카카오·네이버 로그인의 순수 로직입니다. 환경변수·window를 직접 읽지 않고 필요한 것을 받아 씁니다.

export const CALLBACK_PATH = '/oauth/callback'
export const PENDING_KEY = 'hb-admin-oauth'

// reauth: 브라우저에 소셜 로그인이 남아 있어도 비밀번호를 다시 묻게 합니다.
export const PROVIDERS = {
  kakao: { label: '카카오', authorizeUrl: 'https://kauth.kakao.com/oauth/authorize', reauth: { prompt: 'login' } },
  naver: { label: '네이버', authorizeUrl: 'https://nid.naver.com/oauth2.0/authorize', reauth: { auth_type: 'reauthenticate' } },
}

export function isCallbackPath(pathname) {
  return pathname.replace(/\/+$/, '').toLowerCase() === CALLBACK_PATH
}

// 덮어쓰기 값은 이 앱의 콜백 화면(같은 오리진)일 때만 씁니다.
export function resolveRedirectUri(origin, override) {
  if (override) {
    try {
      const url = new URL(override)
      if (url.origin === origin && isCallbackPath(url.pathname)) return override
    } catch {
      // 주소가 아니면 기본값을 씁니다.
    }
  }
  return `${origin}${CALLBACK_PATH}`
}

export function createState() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
}

export function buildAuthorizeUrl(provider, { clientId, redirectUri, state }) {
  const { authorizeUrl, reauth } = PROVIDERS[provider]
  const query = new URLSearchParams({
    response_type: 'code', client_id: clientId, redirect_uri: redirectUri, state, ...reauth,
  })
  return `${authorizeUrl}?${query}`
}

export function savePending(storage, pending) {
  storage.setItem(PENDING_KEY, JSON.stringify(pending))
}

// 한 번만 쓸 수 있게, 꺼내는 즉시 지웁니다.
export function takePending(storage) {
  const raw = storage.getItem(PENDING_KEY)
  storage.removeItem(PENDING_KEY)
  try {
    const pending = JSON.parse(raw)
    const isValid = Object.hasOwn(PROVIDERS, pending?.provider)
      && typeof pending.state === 'string' && pending.state !== ''
      && typeof pending.redirectUri === 'string'
    return isValid ? pending : null
  } catch {
    return null
  }
}

// 콜백 주소를 처리합니다. 우리가 시작한 로그인이 아니면 서버에 아무것도 보내지 않습니다.
export async function finishLogin(params, { storage, login }) {
  const pending = takePending(storage)
  if (!pending || pending.state !== params.get('state')) return { outcome: 'invalid' }
  const { provider, redirectUri, state, from } = pending
  if (params.get('error')) return { outcome: 'cancelled', from }
  const authorizationCode = params.get('code')
  if (!authorizationCode) return { outcome: 'invalid', from }
  try {
    const result = await login({ provider, authorizationCode, redirectUri, state })
    return { ...result, provider, from }
  } catch (error) {
    // 실패 화면에서도 원래 가려던 화면을 잃지 않게 합니다.
    throw Object.assign(error, { from })
  }
}

// 인가 코드는 한 번만 쓸 수 있어, 같은 주소로 화면이 두 번 그려져도(StrictMode) 작업은 한 번만 합니다.
// 실패한 결과도 그대로 돌려주며 자동으로 다시 시도하지 않습니다.
export function createOnce(task) {
  let last = { key: null, promise: null }
  return params => {
    const key = params.toString()
    if (last.key !== key) last = { key, promise: task(params) }
    return last.promise
  }
}
