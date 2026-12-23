// 로그인하지 않았을 때 보낼 주소. 로그아웃한 뒤와 첫 화면에는 돌아올 주소를 붙이지 않습니다.
export function loginPath(pathname, search, reason) {
  if (reason === 'logout' || pathname === '/') return '/login'
  return `/login?redirect=${encodeURIComponent(`${pathname}${search}`)}`
}
