import { ROUTE_PERMISSIONS } from '../routePaths.js'
import { can } from './roles.js'

// 이 역할로 열 수 있는 화면인지(표시용 가드). 등록되지 않은 경로는 열지 않습니다.
export function canOpen(user, routePath) {
  const permission = ROUTE_PERMISSIONS[routePath]
  return !!user && !!permission && can(user.roles, permission)
}

// 로그인하지 않았을 때 보낼 주소. 로그아웃한 뒤와 첫 화면에는 돌아올 주소를 붙이지 않습니다.
export function loginPath(pathname, search, reason) {
  if (reason === 'logout' || pathname === '/') return '/login'
  return `/login?redirect=${encodeURIComponent(`${pathname}${search}`)}`
}
