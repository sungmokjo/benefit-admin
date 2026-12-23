import { buildAuthorizeUrl, createState, resolveRedirectUri, savePending } from './oauthFlow.js'

// 클라이언트 ID는 공개 값입니다. client secret은 백엔드에만 둡니다(VITE_ 값은 번들에 그대로 들어갑니다).
let clientIds = {
  kakao: import.meta.env.VITE_KAKAO_CLIENT_ID,
  naver: import.meta.env.VITE_NAVER_CLIENT_ID,
}
let navigateToProvider = url => window.location.assign(url)

// 예시 모드에서만 바꿉니다.
export function configureOAuth(next) {
  clientIds = next.clientIds
  navigateToProvider = next.navigate
}

// 로그인 창으로 현재 탭을 옮깁니다. 클라이언트 ID가 없으면 false.
export function startSocialLogin(provider, from) {
  const clientId = clientIds[provider]
  if (!clientId) return false
  const redirectUri = resolveRedirectUri(window.location.origin, import.meta.env.VITE_OAUTH_REDIRECT_URI)
  const state = createState()
  savePending(window.sessionStorage, { provider, from, state, redirectUri })
  navigateToProvider(buildAuthorizeUrl(provider, { clientId, redirectUri, state }))
  return true
}
