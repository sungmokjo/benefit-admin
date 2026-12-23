import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { buildUrl, sendJson, setApiBaseUrl } from '../src/api/http.js'
import { json } from './helpers.js'

afterEach(() => setApiBaseUrl(''))

async function sent(options) {
  let call
  await sendJson(async (url, init) => {
    call = { url, ...init }
    return json(200)
  }, '/me', options)
  return call
}

test('VITE_BASE_URL이 없으면 같은 오리진의 상대 경로와 same-origin을 쓴다', async () => {
  setApiBaseUrl(undefined)
  const call = await sent()
  assert.equal(call.url, '/api/v1/me')
  assert.equal(call.credentials, 'same-origin')
})

test('VITE_BASE_URL이 있으면 그 주소로 쿠키를 함께 보내고, 공개 요청은 omit을 지킨다', async () => {
  setApiBaseUrl('https://api.example.com')
  const call = await sent()
  assert.equal(call.url, 'https://api.example.com/api/v1/me')
  assert.equal(call.credentials, 'include')
  assert.equal((await sent({ credentials: 'omit' })).credentials, 'omit')
})

test('끝의 /와 /api/v1은 겹쳐 붙지 않는다', () => {
  for (const value of ['https://api.example.com/', 'https://api.example.com/api/v1', ' https://api.example.com/api/v1/ ']) {
    setApiBaseUrl(value)
    assert.equal(buildUrl('/me'), 'https://api.example.com/api/v1/me')
  }
})
