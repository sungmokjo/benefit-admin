import { ACCOUNTS, createData, MARKER } from './mockData.js'

// 새로고침해도 예시 로그인이 이어지도록 '어느 예시 계정인지'만 남깁니다. 토큰이 아닙니다.
const COOKIE_KEY = `${MARKER}:account`
const PREFIX = '/api/v1'

const ok = (data, meta, status = 200) => new Response(JSON.stringify(meta ? { data, meta } : { data }), { status })
const fail = (status, code, message, fieldErrors) =>
  new Response(JSON.stringify({ error: { code, message, fieldErrors }, traceId: 'mock-trace' }), { status })
const notFound = () => fail(404, 'NOT_FOUND', '요청한 정보를 찾을 수 없어요')

function makeToken(email) {
  const claims = { sub: email, ...ACCOUNTS[email] }
  const bytes = new TextEncoder().encode(JSON.stringify(claims))
  return `mock.${btoa(String.fromCharCode(...bytes))}.mock`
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

  function handle(method, path, query, body) {
    const account = window.sessionStorage.getItem(COOKIE_KEY)
    if (path === '/admin/auth/login') {
      const entry = ACCOUNTS[body.email]
      if (!entry || body.password === 'wrong') return fail(401, 'UNAUTHORIZED', '이메일이나 비밀번호를 다시 확인해 주세요. 5번 연속 틀리면 10분 동안 잠겨요.')
      if (entry.ipBlocked) return fail(403, 'ADMIN_IP_NOT_ALLOWED', '허용되지 않은 네트워크예요')
      return ok({ mfaToken: body.email, otpSetupRequired: !!entry.otpSetupRequired })
    }
    if (path === '/admin/auth/otp/setup' && body.mfaToken === 'setupfail@example.com') return fail(500, 'INTERNAL_ERROR', '일시적인 오류가 발생했어요')
    if (path === '/admin/auth/otp/setup') return ok({ secret: 'MOCKSECRETMOCKSECRET', otpauthUri: 'otpauth://totp/mock?secret=MOCKSECRETMOCKSECRET' })
    if (path === '/admin/auth/otp/verify') {
      if (body.code !== '123456') return fail(401, 'UNAUTHORIZED', '인증번호가 맞지 않아요')
      window.sessionStorage.setItem(COOKIE_KEY, body.mfaToken)
      return ok({ accessToken: makeToken(body.mfaToken) })
    }
    if (path === '/admin/auth/token/refresh') {
      return account ? ok({ accessToken: makeToken(account) }) : fail(401, 'UNAUTHORIZED', '로그인이 필요해요')
    }
    if (path === '/admin/auth/logout') {
      window.sessionStorage.removeItem(COOKIE_KEY)
      return new Response('', { status: 200 })
    }

    // 예시 세션이 지워지면 실제 서버처럼 401을 줘서 만료 흐름을 확인할 수 있게 합니다.
    if (path.startsWith('/admin/') && !account) return fail(401, 'UNAUTHORIZED', '로그인이 필요해요')

    let match
    if (path === '/admin/inquiries') return paged(data.inquiries, query, query.get('status'))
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
        return ok({ items: data.references.filter(item => ['refType', 'status', 'year'].every(key => !query.get(key) || String(item[key]) === query.get(key))) })
      }
      const item = { ...body, referenceId: data.references.length + 1, status: 'DRAFT', rows: body.rows.length, createdBy: account, createdAt: `${today}T12:00:00+09:00`, approvedBy: null, approvedAt: null }
      data.references.unshift(item)
      return ok({ referenceId: item.referenceId, status: item.status }, null, 201)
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
    if ((match = /^\/policies\/(\d+)(\/documents|\/application-guide)?$/.exec(path))) {
      const card = data.policies.find(item => item.policyId === Number(match[1]))
      if (!card) return fail(404, 'POLICY_NOT_FOUND', '정책을 찾을 수 없어요')
      if (match[2] === '/documents') return ok({ policyId: card.policyId, items: [{ documentId: 1, name: '주민등록등본', requirement: 'REQUIRED', sourceText: '(예시) 원문 문구', govCheck: false }] })
      if (match[2]) return ok({ policyId: card.policyId, steps: { verified: true, items: [{ no: 1, text: '(예시) 신청서 작성', sourceUrl: 'https://example.com/source' }] }, afterApply: ['(예시) 결과 확인'] })
      return ok({ card })
    }
    if ((match = /^\/admin\/collection\/sources\/([A-Z_0-9]+)\/runs$/.exec(path))) {
      if (running.has(match[1])) return fail(409, 'COLLECTION_RUNNING', '같은 원천의 수집이 이미 진행 중이에요')
      running.add(match[1])
      return ok({ runId: `run_${match[1]}_mock`, status: 'RUNNING' }, null, 202)
    }
    return notFound()
  }

  return async function createdMockFetch(url, { method = 'GET', body } = {}) {
    const parsed = new URL(url, window.location.origin)
    await new Promise(resolve => setTimeout(resolve, 150))
    return handle(method, parsed.pathname.slice(PREFIX.length), parsed.searchParams, body ? JSON.parse(body) : undefined)
  }
}
