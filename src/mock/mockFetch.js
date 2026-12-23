import { ACCOUNTS, createData, MARKER } from './mockData.js'

// 로그인 창을 다녀오거나 새로고침해도 예시 로그인이 이어지도록 '어느 예시 계정인지'만 남깁니다. 토큰이 아닙니다.
export const SESSION_KEY = `${MARKER}:account`
export const SCENARIO_KEY = `${MARKER}:next`
const PREFIX = '/api/v1'

const ok = (data, meta, status = 200) => new Response(JSON.stringify(meta ? { data, meta } : { data }), { status })
const fail = (status, code, message, fieldErrors) =>
  new Response(JSON.stringify({ error: { code, message, fieldErrors }, traceId: 'mock-trace' }), { status })
const notFound = () => fail(404, 'NOT_FOUND', '요청한 정보를 찾을 수 없어요')

function makeToken(scenario) {
  const { userId, role } = ACCOUNTS[scenario]
  const bytes = new TextEncoder().encode(JSON.stringify({ sub: String(userId), typ: 'access', role }))
  return `mock.${btoa(String.fromCharCode(...bytes))}.mock`
}

// 공급자 로그인 창 대신, 고른 시나리오의 결과를 붙여 콜백 주소로 바로 돌아옵니다.
export const mockOAuth = {
  clientIds: { kakao: 'mock-kakao', naver: 'mock-naver' },
  navigate(authorizeUrl) {
    const request = new URL(authorizeUrl).searchParams
    const callback = new URL(request.get('redirect_uri'))
    const scenario = window.sessionStorage.getItem(SCENARIO_KEY) ?? 'admin'
    callback.searchParams.set('state', request.get('state'))
    if (scenario === 'cancel') callback.searchParams.set('error', 'access_denied')
    else callback.searchParams.set('code', `mock-${scenario}`)
    window.location.assign(callback)
  },
}

function paged(list, query, status) {
  const page = Number(query.get('page') ?? 0)
  const size = Number(query.get('size') ?? 20)
  const filtered = status ? list.filter(item => item.status === status) : list
  return ok(filtered.slice(page * size, (page + 1) * size), {
    page, size, totalElements: filtered.length, totalPages: Math.ceil(filtered.length / size),
  })
}

export function createMockFetch() {
  const data = createData()
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())
  const running = new Set()

  function handle(method, path, query, body, authorization) {
    const scenario = window.sessionStorage.getItem(SESSION_KEY)
    if (/^\/auth\/social\/(kakao|naver)$/.test(path)) {
      const next = String(body.authorizationCode).replace('mock-', '')
      if (next === 'new') return ok({ signupRequired: true, signupToken: 'mock-signup', emailProvided: true })
      if (!ACCOUNTS[next]) return fail(401, 'UNAUTHORIZED', '로그인하지 못했어요')
      window.sessionStorage.setItem(SESSION_KEY, next)
      return ok({ accessToken: makeToken(next), signupRequired: false, role: ACCOUNTS[next].role })
    }
    if (path === '/auth/token/refresh') {
      return scenario ? ok({ accessToken: makeToken(scenario) }) : fail(401, 'UNAUTHORIZED', '로그인이 필요해요')
    }
    if (path === '/auth/logout') {
      if (!authorization) return fail(401, 'UNAUTHORIZED', '로그인이 필요해요')
      window.sessionStorage.removeItem(SESSION_KEY)
      return new Response('', { status: 200 })
    }

    // 예시 세션이 지워지면 Access 토큰 만료처럼 답해 만료 흐름을 확인할 수 있게 합니다.
    if ((path.startsWith('/admin/') || path.startsWith('/me/')) && (!scenario || !authorization)) {
      return fail(401, 'TOKEN_EXPIRED', '로그인이 만료됐어요')
    }
    if (path === '/me/account') return ok(ACCOUNTS[scenario])
    if (path.startsWith('/admin/') && ACCOUNTS[scenario].role !== 'ADMIN') return fail(403, 'FORBIDDEN', '권한이 없어요')

    let match
    if (path === '/admin/inquiries') return paged(data.inquiries, query, query.get('status'))
    if ((match = /^\/admin\/inquiries\/(\d+)$/.exec(path))) {
      const item = data.inquiries.find(entry => entry.inquiryId === Number(match[1]))
      if (!item) return notFound()
      const { inquiryId, status, createdAt, answeredAt, answer } = item
      return ok({
        inquiryId, type: item.category, maskedTitle: item.title, status, createdAt,
        dueAt: '2026-12-22T23:59:59+09:00', answeredAt, maskedBody: item.content, attachmentCount: 0, answer,
      })
    }
    if ((match = /^\/admin\/inquiries\/(\d+)\/answer$/.exec(path))) {
      const item = data.inquiries.find(entry => entry.inquiryId === Number(match[1]))
      if (!item) return notFound()
      Object.assign(item, { answer: body.answer, status: 'ANSWERED', answeredAt: `${today}T12:00:00+09:00` })
      return ok(item)
    }
    if (path === '/admin/privacy/suspension-requests') return paged(data.suspensions, query, query.get('status'))
    if ((match = /^\/admin\/privacy\/suspension-requests\/(\d+)\/process$/.exec(path))) {
      const item = data.suspensions.find(entry => entry.requestId === Number(match[1]))
      if (!item) return notFound()
      if (item.status !== 'RECEIVED') return fail(409, 'SUSPENSION_REQUEST_ALREADY_PROCESSED', '이미 처리된 요청이에요')
      Object.assign(item, body, { processedAt: `${today}T12:00:00+09:00` })
      return ok(item)
    }
    if (path === '/admin/reference-values') {
      if (method === 'GET') {
        const items = data.references.filter(item => ['refType', 'status', 'year'].every(key => !query.get(key) || String(item[key]) === query.get(key)))
        return ok({ items: items.map(item => ({ ...item, rows: item.rows.length })) })
      }
      const rows = body.rows.map(row => ({ bracket: null, halfAmount: null, ...row }))
      const item = { ...body, rows, referenceId: data.references.length + 1, status: 'DRAFT', createdBy: String(ACCOUNTS[scenario].userId), createdAt: `${today}T12:00:00+09:00`, approvedBy: null, approvedAt: null }
      data.references.unshift(item)
      return ok({ referenceId: item.referenceId, status: item.status }, null, 201)
    }
    if ((match = /^\/admin\/reference-values\/(\d+)(\/approve)?$/.exec(path))) {
      const item = data.references.find(entry => entry.referenceId === Number(match[1]))
      if (!item) return notFound()
      if (!match[2]) return ok(item)
      const approver = String(ACCOUNTS[scenario].userId)
      if (item.createdBy === approver) return fail(403, 'SAME_REVIEWER_NOT_ALLOWED', '등록한 운영자는 승인할 수 없어요')
      if (item.status !== 'DRAFT') return fail(409, 'REFERENCE_NOT_DRAFT', '승인 대기 상태가 아니에요')
      Object.assign(item, { status: 'ACTIVE', approvedBy: approver, approvedAt: `${today}T12:00:00+09:00` })
      return ok({ referenceId: item.referenceId, status: item.status, reJudgmentQueued: { policies: 0, users: 0 } })
    }
    if (path === '/admin/documents') return ok({ documents: data.documentMasters })
    if ((match = /^\/admin\/policies\/(\d+)\/(documents|application-steps)$/.exec(path))) {
      const policyId = Number(match[1])
      if (!data.policies.some(item => item.policyId === policyId)) return fail(404, 'POLICY_NOT_FOUND', '정책을 찾을 수 없어요')
      if (match[2] === 'documents') {
        if (method === 'PUT') {
          data.policyDocuments[policyId] = body.documents.map(item => ({ ...item, name: data.documentMasters.find(master => master.documentId === item.documentId)?.name }))
          return ok({ policyId, documents: body.documents.length })
        }
        return ok({ policyId, documents: data.policyDocuments[policyId] ?? [] })
      }
      if (method === 'PUT') {
        data.applicationSteps[policyId] = { ...body, updatedAt: `${today}T12:00:00+09:00` }
        return ok({ policyId, steps: body.steps.length, verified: body.verified })
      }
      return ok({ policyId, steps: [], afterApply: [], verified: false, updatedAt: null, ...data.applicationSteps[policyId] })
    }
    if (path === '/reference-values/median-income') {
      return ok({ years: [{ year: 2026, effectiveFrom: '2026-01-01', rows: [1, 2, 3].map(size => ({ householdSize: size, amount: size * 1000000, halfAmount: size * 500000 })) }], source: { name: '(예시) 출처', url: 'https://example.com/source' } })
    }
    if (path === '/admin/legal-documents') {
      if (data.legal.some(item => item.type === body.type && item.version === body.version)) {
        return fail(409, 'LEGAL_DOCUMENT_VERSION_EXISTS', '이미 등록된 문서 버전이에요')
      }
      data.legal.unshift({ ...body })
      return ok(body, null, 201)
    }
    if ((match = /^\/legal-documents\/([A-Z_]+)(\/versions)?$/.exec(path))) {
      const list = data.legal.filter(item => item.type === match[1]).sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))
      const current = list.find(item => item.effectiveFrom <= today)
      if (match[2]) return ok(list.map(item => ({ version: item.version, title: item.title, effectiveFrom: item.effectiveFrom, current: item === current, upcoming: item.effectiveFrom > today })))
      const item = query.get('version') ? list.find(entry => entry.version === query.get('version')) : current
      return item ? ok({ ...item, current: item === current }) : notFound()
    }
    if (path === '/policies') {
      const keyword = query.get('keyword') ?? ''
      return paged(data.policies.filter(item => item.name.includes(keyword)), query)
    }
    if ((match = /^\/policies\/(\d+)$/.exec(path))) {
      const card = data.policies.find(item => item.policyId === Number(match[1]))
      return card ? ok({ card }) : fail(404, 'POLICY_NOT_FOUND', '정책을 찾을 수 없어요')
    }
    if ((match = /^\/admin\/collection\/sources\/([A-Z_0-9]+)\/runs$/.exec(path))) {
      if (running.has(match[1])) return fail(409, 'COLLECTION_RUNNING', '같은 원천의 수집이 이미 진행 중이에요')
      running.add(match[1])
      return ok({ runId: `run_${match[1]}_mock`, status: 'RUNNING' }, null, 202)
    }
    return notFound()
  }

  return async function createdMockFetch(url, { method = 'GET', body, headers = {} } = {}) {
    const parsed = new URL(url, window.location.origin)
    await new Promise(resolve => setTimeout(resolve, 150))
    return handle(method, parsed.pathname.slice(PREFIX.length), parsed.searchParams, body ? JSON.parse(body) : undefined, headers.Authorization)
  }
}
