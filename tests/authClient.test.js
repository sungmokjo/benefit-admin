import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApiClient } from '../src/api/authClient.js'
import { isOutcomeUnknown } from '../src/api/errors.js'
import { apiError, flush, json, tokenFor } from './helpers.js'

// 재발급할 때마다 새 운영자 토큰을 주고, 재발급한 토큰만 통과시키는 가짜 서버
function fakeServer({ refreshResponse, apiResponse } = {}) {
  const calls = []
  let issued = 0
  const valid = new Set()
  const fetchImpl = async (url, options) => {
    calls.push({ url, ...options })
    await Promise.resolve()
    if (url.endsWith('/auth/token/refresh')) {
      if (refreshResponse) return refreshResponse()
      issued += 1
      const token = tokenFor('1', 'ADMIN', issued)
      valid.add(token)
      return json(200, { data: { accessToken: token } })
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

test('다시 보낸 요청도 TOKEN_EXPIRED면 더 재발급하지 않는다', async () => {
  const server = fakeServer({ apiResponse: () => apiError(401, 'TOKEN_EXPIRED') })
  const client = createApiClient({ fetchImpl: server.fetchImpl })
  client.setToken('t0')
  await assert.rejects(client.request('/admin/a'), { status: 401 })
  assert.equal(server.refreshCount(), 1)
})

test('401 UNAUTHORIZED는 재발급하지 않는다', async () => {
  const server = fakeServer({ apiResponse: () => apiError(401, 'UNAUTHORIZED') })
  const client = createApiClient({ fetchImpl: server.fetchImpl })
  client.setToken('t0')
  await assert.rejects(client.request('/admin/a'), { code: 'UNAUTHORIZED' })
  assert.equal(server.refreshCount(), 0)
  assert.equal(server.calls.length, 1)
})

test('로그인 요청은 재발급하지 않고, 준 토큰이 없으면 Authorization을 붙이지 않는다', async () => {
  const server = fakeServer({ apiResponse: () => apiError(401, 'TOKEN_EXPIRED') })
  const client = createApiClient({ fetchImpl: server.fetchImpl })
  client.setToken('t0')
  await assert.rejects(client.authPost('/auth/social/kakao', {}), { status: 401 })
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
  await flush()
  client.setToken(null)
  release(json(200, { data: { accessToken: tokenFor('1') } }))
  await pending
  assert.equal(client.hasToken(), false)
})

test('403은 로그아웃시키지도 재발급하지도 않는다', async () => {
  const server = fakeServer({ apiResponse: () => apiError(403, 'FORBIDDEN') })
  let expired = 0
  const client = createApiClient({ fetchImpl: server.fetchImpl, onSessionExpired: () => { expired += 1 } })
  client.setToken('t0')
  await assert.rejects(client.request('/admin/a'), { status: 403, code: 'FORBIDDEN' })
  assert.equal(expired, 0)
  assert.equal(client.hasToken(), true)
  assert.equal(server.refreshCount(), 0)
})

test('재발급한 토큰이 USER면 거절하고 원래 요청을 다시 보내지 않는다', async () => {
  const server = fakeServer({
    refreshResponse: () => json(200, { data: { accessToken: tokenFor('2', 'USER') } }),
    apiResponse: () => apiError(401, 'TOKEN_EXPIRED'),
  })
  let denied = 0
  const client = createApiClient({ fetchImpl: server.fetchImpl, onRoleDenied: () => { denied += 1 } })
  client.setToken(tokenFor('1'))
  await assert.rejects(client.request('/admin/a', { method: 'PUT', body: {} }), { code: 'NOT_ADMIN' })
  assert.equal(denied, 1)
  assert.equal(client.hasToken(), false)
  assert.equal(server.calls.filter(call => call.url.endsWith('/admin/a')).length, 1)
  assert.equal(server.calls.some(call => call.url.endsWith('/auth/logout')), false)
})

test('잠금이 없어도 로그인 요청과 재발급은 겹치지 않는다', async () => {
  const server = fakeServer()
  const client = createApiClient({ fetchImpl: server.fetchImpl })
  let release
  const login = client.exclusive(() => new Promise(resolve => { release = resolve }))
  const refreshed = client.refresh()
  await flush()
  assert.equal(server.refreshCount(), 0)
  release()
  await Promise.all([login, refreshed])
  assert.equal(server.refreshCount(), 1)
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
