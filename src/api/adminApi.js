import { BLOCKED_ACTIONS } from '../config/blockedActions.js'
import { client } from './client.js'
import { ApiError } from './errors.js'

const get = (path, query) => client.request(path, { query })
const post = (path, body) => client.request(path, { method: 'POST', body })
const put = (path, body) => client.request(path, { method: 'PUT', body })

// 버튼 비활성과 별개로, 막아 둔 작업은 요청 자체를 보내지 않습니다.
function unlessBlocked(action, send) {
  const reason = BLOCKED_ACTIONS[action]
  if (reason) return Promise.reject(new ApiError(reason, { code: 'ACTION_BLOCKED' }))
  return send()
}

export const PAGE_SIZE = 20
const MAX_PAGE_SIZE = 50

export const inquiryApi = {
  list: ({ status, page, size = PAGE_SIZE }) => get('/admin/inquiries', { status, page, size }),
  // 서버가 개인정보를 가려서 주고, 부를 때마다 열람 기록을 남깁니다.
  detail: id => get(`/admin/inquiries/${encodeURIComponent(id)}`),
  answer: (id, answer) => put(`/admin/inquiries/${encodeURIComponent(id)}/answer`, { answer }),
}

export const suspensionApi = {
  list: ({ status, page, size = PAGE_SIZE }) => get('/admin/privacy/suspension-requests', { status, page, size }),
  process: (id, body) => put(`/admin/privacy/suspension-requests/${encodeURIComponent(id)}/process`, body),
}

// 상세 조회 API가 없어, 목록을 처음부터 훑어 항목 하나를 찾습니다. 없으면 null.
export async function findInPages(list, matches) {
  for (let page = 0; ; page += 1) {
    const { data, meta } = await list({ page, size: MAX_PAGE_SIZE })
    const found = (data ?? []).find(matches)
    if (found) return found
    if (!meta || page + 1 >= meta.totalPages) return null
  }
}

export const referenceApi = {
  list: ({ refType, year, status } = {}) => get('/admin/reference-values', { refType, year, status }),
  detail: id => get(`/admin/reference-values/${encodeURIComponent(id)}`),
  create: body => post('/admin/reference-values', body),
  approve: id => unlessBlocked('approveReference', () => post(`/admin/reference-values/${encodeURIComponent(id)}/approve`)),
  medianIncome: years => client.publicGet('/reference-values/median-income', { years }),
}

export const legalApi = {
  create: body => post('/admin/legal-documents', body),
  get: (type, version) => client.publicGet(`/legal-documents/${encodeURIComponent(type)}`, { version }),
  versions: type => client.publicGet(`/legal-documents/${encodeURIComponent(type)}/versions`),
}

export const policyApi = {
  search: ({ keyword, page }) => client.publicGet('/policies', { keyword, page, size: PAGE_SIZE }),
  detail: id => client.publicGet(`/policies/${encodeURIComponent(id)}`),
  documentMasters: () => get('/admin/documents'),
  documents: id => client.publicGet(`/policies/${encodeURIComponent(id)}/documents`),
  applicationGuide: id => client.publicGet(`/policies/${encodeURIComponent(id)}/application-guide`),
  saveDocuments: (id, body) =>
    unlessBlocked('saveDocuments', () => put(`/admin/policies/${encodeURIComponent(id)}/documents`, body)),
  saveApplicationSteps: (id, body) =>
    unlessBlocked('saveApplicationSteps', () => put(`/admin/policies/${encodeURIComponent(id)}/application-steps`, body)),
}

export const collectionApi = {
  run: (source, body) => post(`/admin/collection/sources/${encodeURIComponent(source)}/runs`, body),
}
