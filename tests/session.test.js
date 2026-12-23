import assert from 'node:assert/strict'
import { test } from 'node:test'
import { referenceApi, policyApi } from '../src/api/adminApi.js'
import { createApiClient } from '../src/api/authClient.js'
import { setTransport } from '../src/api/client.js'
import { BLOCKED_ACTIONS } from '../src/config/blockedActions.js'
import { apiError, flush, granted, json, tokenFor } from './helpers.js'

const unauthorized = () => apiError(401, 'TOKEN_EXPIRED')
const write = client => client.request('/admin/inquiries/1/answer', { method: 'PUT', body: { answer: 'a' } })

test('재발급을 기다리는 사이 세션이 바뀌면 쓰기를 다시 보내지 않는다', async () => {
  let release
  let writes = 0
  const client = createApiClient({
    fetchImpl: url => {
      if (url.endsWith('/token/refresh')) return new Promise(resolve => { release = resolve })
      writes += 1
      return Promise.resolve(unauthorized())
    },
  })
  client.setToken(tokenFor('a'))
  const result = assert.rejects(write(client), { code: 'SESSION_CHANGED' })
  await flush()
  client.setToken(tokenFor('b'))
  release(granted('a'))
  await result
  assert.equal(writes, 1)
})

test('재발급이 다른 계정의 토큰을 주면 쓰기를 다시 보내지 않는다', async () => {
  let writes = 0
  const client = createApiClient({
    fetchImpl: async url => {
      if (url.endsWith('/token/refresh')) return granted('b')
      writes += 1
      return unauthorized()
    },
  })
  client.setToken(tokenFor('a'))
  await assert.rejects(write(client), { code: 'SESSION_CHANGED' })
  assert.equal(writes, 1)
})

test('세션이 바뀐 뒤의 재발급은 앞선 요청이 끝난 다음에 보내고, 이전 결과는 쓰지 않는다', async () => {
  const releases = []
  const seen = []
  const client = createApiClient({
    fetchImpl: () => new Promise(resolve => releases.push(resolve)),
    onToken: token => seen.push(token),
  })
  const stale = client.refresh()
  await flush()
  client.setToken(null)
  const current = client.refresh()
  await flush()
  assert.equal(releases.length, 1)
  releases[0](granted('a'))
  await stale
  await flush()
  assert.equal(releases.length, 2)
  releases[1](granted('b'))
  await current
  assert.deepEqual(seen, [tokenFor('b')])
})

test('막아 둔 작업 셋은 이유 문자열이 있고 요청을 보내지 않는다', async () => {
  assert.deepEqual(Object.keys(BLOCKED_ACTIONS).sort(), ['approveReference', 'saveApplicationSteps', 'saveDocuments'])
  for (const reason of Object.values(BLOCKED_ACTIONS)) assert.equal(typeof reason, 'string')
  let calls = 0
  setTransport(async () => {
    calls += 1
    return json(200, { data: null })
  })
  for (const run of [() => referenceApi.approve(1), () => policyApi.saveDocuments(1, {}), () => policyApi.saveApplicationSteps(1, {})]) {
    await assert.rejects(run(), { code: 'ACTION_BLOCKED' })
  }
  assert.equal(calls, 0)
})
