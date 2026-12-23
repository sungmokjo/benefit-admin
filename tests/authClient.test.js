import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApiClient } from '../src/api/authClient.js'
import { isOutcomeUnknown } from '../src/api/errors.js'

const json = (status, body) => new Response(body === undefined ? '' : JSON.stringify(body), { status })
const apiError = (status, code) => json(status, { error: { code, message: code }, traceId: 't' })

// 재발급할 때마다 token-1, token-2…를 주고, valid에 든 토큰만 통과시키는 가짜 서버
function fakeServer({ refreshResponse, apiResponse } = {}) {
  const calls = []
  let issued = 0
  const valid = new Set()
  const fetchImpl = async (url, options) => {
    calls.push({ url, ...options })
    await Promise.resolve()
    if (url.endsWith('/admin/auth/token/refresh')) {
      if (refreshResponse) return refreshResponse()
      issued += 1
      valid.add(`token-${issued}`)
      return json(200, { data: { accessToken: `token-${issued}` } })
    }
    if (apiResponse) return apiResponse(url)
    const token = options.headers.Authorization?.replace('Bearer ', '')
    return valid.has(token) ? json(200, { data: 'ok' }) : apiError(401, 'TOKEN_EXPIRED')
  }
  const refreshCount = () => calls.filter(call => call.url.endsWith('/token/refresh')).length
  return { fetchImpl, calls, refreshCount }
}

test('동시에 여러 요청이 401을 받아도 재발급은 한 번', async () => {
  const server = fakeServer()
  const client = createApiClient({ fetchImpl: server.fetchImpl })
  client.setToken('expired')
  const results = await Promise.all([client.request('/admin/a'), client.request('/admin/b'), client.request('/admin/c')])
  assert.deepEqual(results.map(result => result.data), ['ok', 'ok', 'ok'])
  assert.equal(server.refreshCount(), 1)
})

test('토큰이 없으면(새로고침 직후) 먼저 재발급하고, 동시 호출은 합친다', async () => {
  const server = fakeServer()
  const client = createApiClient({ fetchImpl: server.fetchImpl })
  await Promise.all([client.refresh(), client.refresh(), client.request('/admin/a')])
  assert.equal(server.refreshCount(), 1)
})

test('재발급은 navigator.locks 잠금 안에서 한다', async () => {
  const server = fakeServer()
  const locked = []
  const locks = { request: (name, run) => { locked.push(name); return run() } }
  await createApiClient({ fetchImpl: server.fetchImpl, locks }).refresh()
  assert.deepEqual(locked, ['hb-admin-token-refresh'])
})

test('다시 보낸 요청도 401이면 더 재발급하지 않는다', async () => {
  const server = fakeServer({ apiResponse: () => apiError(401, 'UNAUTHORIZED') })
  const client = createApiClient({ fetchImpl: server.fetchImpl })
  client.setToken('t0')
  await assert.rejects(client.request('/admin/a'), { status: 401 })
  assert.equal(server.refreshCount(), 1)
})

test('로그인·OTP 요청의 401은 재발급하지 않고 Authorization을 붙이지 않는다', async () => {
  const server = fakeServer({ apiResponse: () => apiError(401, 'UNAUTHORIZED') })
  const client = createApiClient({ fetchImpl: server.fetchImpl })
  client.setToken('t0')
  await assert.rejects(client.authPost('/admin/auth/login', {}), { status: 401 })
  assert.equal(server.refreshCount(), 0)
  assert.equal(server.calls[0].headers.Authorization, undefined)
})

test('공개 GET에는 Authorization과 쿠키를 보내지 않는다', async () => {
  const server = fakeServer({ apiResponse: () => json(200, { data: [] }) })
  const client = createApiClient({ fetchImpl: server.fetchImpl })
  client.setToken('t0')
  await client.publicGet('/policies', { keyword: '', page: 0 })
  assert.equal(server.calls[0].url, '/api/v1/policies?page=0')
  assert.equal(server.calls[0].headers.Authorization, undefined)
  assert.equal(server.calls[0].credentials, 'omit')
})

test('재발급이 401이면 세션 만료를 알린다', async () => {
  const server = fakeServer({ refreshResponse: () => apiError(401, 'UNAUTHORIZED') })
  let expired = 0
  const client = createApiClient({ fetchImpl: server.fetchImpl, onSessionExpired: () => { expired += 1 } })
  client.setToken('old')
  await assert.rejects(client.request('/admin/a'), { status: 401 })
  assert.equal(expired, 1)
  assert.equal(client.hasToken(), false)
})

test('재발급이 네트워크 오류면 로그아웃시키지 않는다', async () => {
  const server = fakeServer({ refreshResponse: () => { throw new TypeError('offline') } })
  let expired = 0
  const client = createApiClient({ fetchImpl: server.fetchImpl, onSessionExpired: () => { expired += 1 } })
  client.setToken('old')
  await assert.rejects(client.request('/admin/a'), { code: 'NETWORK_ERROR' })
  assert.equal(expired, 0)
  assert.equal(client.hasToken(), true)
})

test('로그아웃 뒤에 도착한 재발급 결과는 토큰을 되살리지 않는다', async () => {
  let release
  const server = fakeServer({ refreshResponse: () => new Promise(resolve => { release = resolve }) })
  const client = createApiClient({ fetchImpl: server.fetchImpl })
  const pending = client.refresh()
  await Promise.resolve()
  client.setToken(null)
  release(json(200, { data: { accessToken: 'late' } }))
  await pending
  assert.equal(client.hasToken(), false)
})

test('403 ADMIN_IP_NOT_ALLOWED만 IP 차단으로 알리고, 어떤 403도 로그아웃시키지 않는다', async () => {
  for (const [code, expected] of [['ADMIN_IP_NOT_ALLOWED', 1], ['FORBIDDEN', 0], ['SAME_REVIEWER_NOT_ALLOWED', 0]]) {
    const server = fakeServer({ apiResponse: () => apiError(403, code) })
    let blocked = 0
    let expired = 0
    const client = createApiClient({
      fetchImpl: server.fetchImpl,
      onIpBlocked: () => { blocked += 1 },
      onSessionExpired: () => { expired += 1 },
    })
    client.setToken('t0')
    await assert.rejects(client.request('/admin/a'), { status: 403, code })
    assert.equal(blocked, expected, code)
    assert.equal(expired, 0, code)
    assert.equal(client.hasToken(), true, code)
    assert.equal(server.refreshCount(), 0, code)
  }
})

test('504·네트워크 오류만 접수 여부를 알 수 없고, 쓰기는 자동으로 다시 보내지 않는다', async () => {
  const cases = [
    [() => json(504), true],
    [() => { throw new TypeError('reset') }, true],
    [() => apiError(409, 'COLLECTION_RUNNING'), false],
    [() => apiError(503, 'EXTERNAL_API_FAILED'), false],
  ]
  for (const [apiResponse, expected] of cases) {
    const server = fakeServer({ apiResponse })
    const client = createApiClient({ fetchImpl: server.fetchImpl })
    client.setToken('t0')
    const error = await client
      .request('/admin/collection/sources/GOV24/runs', { method: 'POST', body: {} })
      .catch(failure => failure)
    assert.equal(isOutcomeUnknown(error), expected)
    assert.equal(server.calls.length, 1)
  }
})
