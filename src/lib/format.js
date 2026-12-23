// 서버가 준 날짜 문자열을 시간대 변환 없이 그대로 잘라 보여 줍니다.
export function formatDateTime(value) {
  if (!value) return '-'
  const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/.exec(value)
  return match ? `${match[1]} ${match[2]}` : value
}

export function todayInSeoul(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

export function formatAmount(value) {
  return typeof value === 'number' ? `${value.toLocaleString('ko-KR')}원` : '-'
}

export function parsePage(value) {
  const page = Number.parseInt(value ?? '', 10)
  return Number.isInteger(page) && page > 0 ? page : 0
}
