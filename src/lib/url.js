// 로그인 뒤 돌아갈 주소는 이 사이트의 경로만 받습니다. 그 밖에는 null.
export function safeInternalPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null
  // 역슬래시와 제어 문자는 브라우저가 다른 주소로 해석할 수 있습니다.
  if (value.includes('\\') || [...value].some(char => char.charCodeAt(0) < 32)) return null
  if (value === '/login' || value.startsWith('/login/') || value.startsWith('/login?')) return null
  return value
}

export function safeHttpUrl(value) {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}
