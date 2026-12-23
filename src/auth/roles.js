// ADMIN은 노션 명세에는 없지만 서버 SecurityConfig가 편집·승인을 모두 허용하는 역할입니다.
const EDITOR_ROLES = ['ADMIN_EDITOR', 'ADMIN']
const APPROVER_ROLES = ['ADMIN_APPROVER', 'ADMIN']

export const PERMISSION = {
  edit: 'edit',
  approve: 'approve',
  viewReference: 'viewReference',
}

export function normalizeRoles(roles) {
  const list = Array.isArray(roles) ? roles : typeof roles === 'string' ? roles.split(/[\s,]+/) : []
  return list.filter(role => typeof role === 'string' && role).map(role => role.replace(/^ROLE_/, ''))
}

export function can(roles, permission) {
  const owned = normalizeRoles(roles)
  const isEditor = owned.some(role => EDITOR_ROLES.includes(role))
  const isApprover = owned.some(role => APPROVER_ROLES.includes(role))
  if (permission === PERMISSION.edit) return isEditor
  if (permission === PERMISSION.approve) return isApprover
  if (permission === PERMISSION.viewReference) return isEditor || isApprover
  return false
}

// 로그인 뒤 처음 보여 줄 화면. 볼 수 있는 화면이 없으면 null.
export function homePath(roles) {
  if (can(roles, PERMISSION.edit)) return '/inquiries'
  if (can(roles, PERMISSION.viewReference)) return '/reference-values'
  return null
}

export function roleLabels(roles) {
  const labels = { ADMIN_EDITOR: '검수', ADMIN_APPROVER: '승인', ADMIN_MANAGER: '관리', ADMIN: '관리자' }
  return normalizeRoles(roles).map(role => labels[role]).filter(Boolean)
}

// 화면 표시·메뉴 가드용으로만 읽습니다. 실제 권한 검사는 서버가 합니다.
export function readTokenClaims(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(part), char => char.charCodeAt(0))
    const claims = JSON.parse(new TextDecoder().decode(bytes))
    return {
      subject: String(claims.sub ?? ''),
      name: typeof claims.name === 'string' ? claims.name : '',
      roles: normalizeRoles(claims.roles),
    }
  } catch {
    return { subject: '', name: '', roles: [] }
  }
}
