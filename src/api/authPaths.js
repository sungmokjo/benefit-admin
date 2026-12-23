// 사용자 사이트와 같은 인증 API를 씁니다(benefit-server develop 코드 기준, 실서버 미확인).
export const AUTH_PATHS = {
  social: provider => `/auth/social/${provider}`, // { authorizationCode, redirectUri, state }
  refresh: '/auth/token/refresh', // refresh_token 쿠키 → { accessToken }
  logout: '/auth/logout', // Bearer + 쿠키
  account: '/me/account', // { userId, provider, email, name, role, createdAt }
}
