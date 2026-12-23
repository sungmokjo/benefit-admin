import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  buildAuthorizeUrl, createOnce, createState, finishLogin, PENDING_KEY, resolveRedirectUri, savePending,
} from '../src/auth/oauthFlow.js'
import { memoryStorage } from './helpers.js'

const pending = { provider: 'kakao', from: '/inquiries', state: 'abc', redirectUri: 'http://localhost:5300/oauth/callback' }

function setup(saved = pending) {
  const storage = memoryStorage()
  if (saved) savePending(storage, saved)
  const calls = []
  const login = async body => {
    calls.push(body)
    return { outcome: 'admin' }
  }
  return { storage, login, calls }
}

test('로그인 창 주소는 다시 인증하도록 요청한다', () => {
  const options = { clientId: 'id', redirectUri: pending.redirectUri, state: 's' }
  const kakao = new URL(buildAuthorizeUrl('kakao', options))
  const naver = new URL(buildAuthorizeUrl('naver', options))
  assert.equal(kakao.searchParams.get('prompt'), 'login')
  assert.equal(naver.searchParams.get('auth_type'), 'reauthenticate')
  assert.equal(naver.searchParams.get('redirect_uri'), pending.redirectUri)
  assert.match(createState(), /^[0-9a-f]{32}$/)
})

test('redirectUri 덮어쓰기는 같은 오리진의 콜백 주소만', () => {
  const origin = 'http://localhost:5300'
  assert.equal(resolveRedirectUri(origin), `${origin}/oauth/callback`)
  assert.equal(resolveRedirectUri(origin, `${origin}/oauth/callback/`), `${origin}/oauth/callback/`)
  for (const override of ['https://evil.example/oauth/callback', `${origin}/other`, 'broken']) {
    assert.equal(resolveRedirectUri(origin, override), `${origin}/oauth/callback`, override)
  }
})

test('state가 다르거나 저장값이 없으면 요청하지 않고, 저장값은 지운다', async () => {
  for (const [saved, query] of [[pending, 'code=c&state=other'], [null, 'code=c&state=abc'], [pending, 'code=c']]) {
    const { storage, login, calls } = setup(saved)
    assert.equal((await finishLogin(new URLSearchParams(query), { storage, login })).outcome, 'invalid')
    assert.equal(calls.length, 0)
    assert.equal(storage.getItem(PENDING_KEY), null)
  }
})

test('같은 콜백 주소를 다시 쓰면 요청하지 않는다', async () => {
  const { storage, login, calls } = setup()
  const params = new URLSearchParams('code=c&state=abc')
  assert.deepEqual(await finishLogin(params, { storage, login }), { outcome: 'admin', provider: 'kakao', from: '/inquiries' })
  assert.equal((await finishLogin(params, { storage, login })).outcome, 'invalid')
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0], { provider: 'kakao', authorizationCode: 'c', redirectUri: pending.redirectUri, state: 'abc' })
})

test('동시에 두 번 처리해도(StrictMode) 로그인 요청은 한 번이고, 실패해도 다시 보내지 않는다', async () => {
  const { storage } = setup()
  let calls = 0
  const login = async () => {
    calls += 1
    throw new Error('fail')
  }
  const once = createOnce(params => finishLogin(params, { storage, login }))
  const params = new URLSearchParams('code=c&state=abc')
  await Promise.all([assert.rejects(once(params)), assert.rejects(once(params))])
  await assert.rejects(once(params), { from: '/inquiries' })
  assert.equal(calls, 1)
})

test('취소는 state를 확인한 뒤 알리고 요청하지 않는다', async () => {
  const { storage, login, calls } = setup()
  const result = await finishLogin(new URLSearchParams('error=access_denied&state=abc'), { storage, login })
  assert.deepEqual(result, { outcome: 'cancelled', from: '/inquiries' })
  assert.equal(calls.length, 0)
})
