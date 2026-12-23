export const DEFAULT_ERROR_MESSAGE = '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.'

// status가 0이면 서버 응답을 받기 전에 실패한 오류입니다.
export class ApiError extends Error {
  constructor(message, { status = 0, code, fieldErrors, traceId, cause } = {}) {
    super(message, { cause })
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = Array.isArray(fieldErrors) ? fieldErrors : []
    this.traceId = traceId ?? null
  }
}

export const IP_BLOCKED_CODE = 'ADMIN_IP_NOT_ALLOWED'

export function isIpBlocked(error) {
  return error?.status === 403 && error.code === IP_BLOCKED_CODE
}

// 쓰기 요청이 서버에 반영됐는지 알 수 없는 실패입니다. 이때는 자동으로 다시 보내지 않습니다.
export function isOutcomeUnknown(error) {
  if (!(error instanceof ApiError)) return false
  if (error.code === 'NETWORK_ERROR' || error.code === 'INVALID_RESPONSE') return true
  if (error.status === 504 || error.code === 'INTERNAL_ERROR') return true
  return error.status >= 500 && error.code === 'HTTP_ERROR'
}

export function errorMessage(error) {
  if (!(error instanceof ApiError)) return DEFAULT_ERROR_MESSAGE
  if (error.code === 'FORBIDDEN') return '이 작업을 할 권한이 없어요.'
  return error.message
}
