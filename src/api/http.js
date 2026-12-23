import { ApiError, DEFAULT_ERROR_MESSAGE } from './errors.js'

const API_PATH = '/api/v1'
// 비어 있으면 같은 오리진의 상대 경로를 씁니다.
let apiOrigin = ''

// VITE_BASE_URL. 끝의 '/'나 '/api/v1'을 붙여 적어도 같게 봅니다.
export function setApiBaseUrl(value) {
  apiOrigin = (value ?? '').trim().replace(/\/+$/, '').replace(/\/api\/v1$/, '')
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function buildUrl(path, query) {
  const params = new URLSearchParams()
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.append(key, value)
  })
  const search = params.toString()
  return `${apiOrigin}${API_PATH}${path}${search ? `?${search}` : ''}`
}

function parseJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

function toHttpError(status, payload) {
  const serverError = payload?.error
  if (!isPlainObject(serverError)) {
    // 프록시가 보낸 HTML 등이 화면에 노출되지 않도록 원문을 담지 않습니다.
    return new ApiError(DEFAULT_ERROR_MESSAGE, { status, code: 'HTTP_ERROR' })
  }
  return new ApiError(serverError.message || DEFAULT_ERROR_MESSAGE, {
    status,
    code: serverError.code || 'HTTP_ERROR',
    fieldErrors: serverError.fieldErrors,
    traceId: payload.traceId,
  })
}

// JSON 요청 한 번을 보내고 { data, meta, status }를 돌려줍니다. 실패하면 ApiError를 던집니다.
export async function sendJson(fetchImpl, path, { method = 'GET', query, body, token, credentials } = {}) {
  // 다른 주소의 백엔드에는 'include'여야 Refresh 쿠키가 오갑니다.
  const cookieMode = credentials ?? (apiOrigin ? 'include' : 'same-origin')
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  let requestBody
  if (body !== undefined) {
    requestBody = JSON.stringify(body)
    headers['Content-Type'] = 'application/json'
  }

  let response
  let text
  try {
    response = await fetchImpl(buildUrl(path, query), { method, headers, body: requestBody, credentials: cookieMode })
    text = await response.text()
  } catch (error) {
    throw new ApiError('서버에 연결하지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.', {
      code: 'NETWORK_ERROR',
      cause: error,
    })
  }

  const isEmpty = text.trim() === ''
  const payload = isEmpty ? undefined : parseJson(text)
  if (!response.ok) throw toHttpError(response.status, payload)
  if (isEmpty) return { data: null, meta: null, status: response.status }
  if (!isPlainObject(payload)) {
    throw new ApiError('서버 응답을 읽지 못했어요.', { status: response.status, code: 'INVALID_RESPONSE' })
  }
  return { data: payload.data ?? null, meta: payload.meta ?? null, status: response.status }
}
