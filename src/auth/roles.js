export const ADMIN_ROLE = 'ADMIN'

export function isAdminRole(role) {
  return role === ADMIN_ROLE
}

// 화면 표시·메뉴 가드용으로만 읽습니다. 실제 권한 검사는 서버가 합니다.
export function readTokenClaims(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(part), char => char.charCodeAt(0))
    const claims = JSON.parse(new TextDecoder().decode(bytes))
    return {
      subject: String(claims.sub ?? ''),
      role: typeof claims.role === 'string' ? claims.role : '',
    }
  } catch {
    return { subject: '', role: '' }
  }
}
