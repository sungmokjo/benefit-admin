import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { setTransport } from '../src/api/client.js'
import { completeSocialLogin, idleLogout, logout, restoreSession, session } from '../src/auth/session.js'
import { IDLE_LIMIT_MS, isIdle, markActive } from '../src/auth/idle.js'
import { listDrafts, writeDraft } from '../src/lib/draftStore.js'
import { apiError, flush, json, memoryStorage, tokenFor } from './helpers.js'

globalThis.window = { sessionStorage: memoryStorage(), localStorage: memoryStorage(), location: { pathname: '/inquiries' } }

const input = { provider: 'kakao', authorizationCode: 'c', redirectUri: 'http://x/oauth/callback', state: 's' }
let calls = []

function serve(routes) {
  calls = []
  setTransport(async (url, options) => {
    calls.push({ url, ...options })
    const route = Object.keys(routes).find(path => url.endsWith(path))
    return route ? routes[route]() : apiError(404, 'NOT_FOUND')
  })
}
const count = path => calls.filter(call => call.url.endsWith(path)).length
const loginAs = role => () => json(200, { data: { accessToken: tokenFor('1', role), role, signupRequired: false } })
const account = () => json(200, { data: { userId: 1, name: '가나', role: 'ADMIN' } })
const ok = () => json(200)
const draft = () => writeDraft('1', 'inquiry-answer:1', { value: '작성 중', base: null, send: '' })
const refreshAs = role => () => json(200, { data: { accessToken: tokenFor('1', role, 1) } })

// 첫 응답들을 차례로 주고, 마지막 것을 계속 줍니다.
const inOrder = (...responses) => () => (responses.length > 1 ? responses.shift() : responses[0])()

async function loginAdmin(routes) {
  serve({ '/auth/social/kakao': loginAs('ADMIN'), '/me/account': account, ...routes })
  await completeSocialLogin(input)
  await flush()
  draft()
}

beforeEach(async () => {
  serve({ '/auth/logout': ok, '/auth/token/refresh': () => apiError(401, 'UNAUTHORIZED') })
  await logout()
  await flush()
})

test('ADMIN이면 로그인하고 이름을 계정 API로 채운다', async () => {
  serve({ '/auth/social/kakao': loginAs('ADMIN'), '/me/account': account })
  assert.deepEqual(await completeSocialLogin(input), { outcome: 'admin' })
  await flush()
  await flush()
  assert.deepEqual(session.getState().user, { subject: '1', role: 'ADMIN', name: '가나' })
  assert.deepEqual(JSON.parse(calls[0].body), { authorizationCode: 'c', redirectUri: input.redirectUri, state: 's' })
})

test('이름을 못 불러와도 로그인은 유지한다', async () => {
  serve({ '/auth/social/kakao': loginAs('ADMIN') })
  await completeSocialLogin(input)
  await flush()
  await flush()
  assert.equal(session.getState().status, 'authed')
  assert.equal(session.getState().user.name, '')
})

test('USER면 그 토큰으로 로그아웃만 한 번 하고 저장하지 않는다', async () => {
  serve({ '/auth/social/kakao': loginAs('USER'), '/auth/logout': ok })
  assert.deepEqual(await completeSocialLogin(input), { outcome: 'notAdmin', isLoggedOut: true })
  assert.equal(count('/auth/logout'), 1)
  assert.equal(calls[1].headers.Authorization, `Bearer ${tokenFor('1', 'USER')}`)
  assert.equal(count('/me/account'), 0)
  assert.equal(session.getState().status, 'anonymous')
})

test('USER 로그아웃이 실패하면 성공으로 알리지 않는다', async () => {
  serve({ '/auth/social/kakao': loginAs('USER'), '/auth/logout': () => apiError(500, 'INTERNAL_ERROR') })
  assert.deepEqual(await completeSocialLogin(input), { outcome: 'notAdmin', isLoggedOut: false })
  assert.equal(count('/auth/logout'), 1)
})

test('가입이 필요한 계정은 가입·로그아웃을 호출하지 않는다', async () => {
  serve({ '/auth/social/kakao': () => json(200, { data: { signupRequired: true, signupToken: 't' } }) })
  assert.deepEqual(await completeSocialLogin(input), { outcome: 'signupRequired' })
  assert.equal(calls.length, 1)
})

test('부팅 때 USER 쿠키면 권한 없음으로 두고 서버 로그아웃을 부르지 않는다', async () => {
  serve({ '/auth/token/refresh': () => json(200, { data: { accessToken: tokenFor('2', 'USER') } }) })
  await restoreSession()
  assert.deepEqual(session.getState(), { status: 'anonymous', user: null, reason: 'notAdmin' })
  assert.equal(calls.length, 1)
})

test('로그아웃이 실패하면 로그인 상태를 유지한다', async () => {
  serve({ '/auth/social/kakao': loginAs('ADMIN'), '/me/account': account, '/auth/logout': () => apiError(500, 'INTERNAL_ERROR') })
  await completeSocialLogin(input)
  await assert.rejects(logout(), { status: 500 })
  assert.equal(session.getState().status, 'authed')
})

test('로그아웃의 401 TOKEN_EXPIRED는 재발급 뒤 새 토큰으로 한 번 다시 보낸다', async () => {
  await loginAdmin({
    '/auth/logout': inOrder(() => apiError(401, 'TOKEN_EXPIRED'), ok),
    '/auth/token/refresh': refreshAs('ADMIN'),
  })
  await logout()
  assert.equal(count('/auth/logout'), 2)
  assert.equal(count('/auth/token/refresh'), 1)
  assert.equal(calls.at(-1).headers.Authorization, `Bearer ${tokenFor('1', 'ADMIN', 1)}`)
  assert.equal(session.getState().reason, 'logout')
  assert.deepEqual(listDrafts(null), [])
})

test('다시 보낸 로그아웃도 401 UNAUTHORIZED면 성공으로 처리하지 않는다', async () => {
  await loginAdmin({
    '/auth/logout': () => apiError(401, 'UNAUTHORIZED'),
    '/auth/token/refresh': refreshAs('ADMIN'),
  })
  await assert.rejects(logout(), { code: 'UNAUTHORIZED' })
  assert.equal(count('/auth/logout'), 2)
  assert.equal(session.getState().status, 'authed')
  assert.equal(listDrafts('1').length, 1)
})

test('로그아웃 중 재발급이 401이면 쿠키가 무효라 로그아웃으로 처리한다', async () => {
  await loginAdmin({
    '/auth/logout': () => apiError(401, 'UNAUTHORIZED'),
    '/auth/token/refresh': () => apiError(401, 'UNAUTHORIZED'),
  })
  await logout()
  assert.equal(count('/auth/logout'), 1)
  assert.equal(session.getState().reason, 'logout')
  assert.deepEqual(listDrafts(null), [])
})

test('로그아웃 중 재발급이 USER면 그 토큰으로 서버 로그아웃하고 초안을 지운다', async () => {
  await loginAdmin({
    '/auth/logout': inOrder(() => apiError(401, 'TOKEN_EXPIRED'), ok),
    '/auth/token/refresh': refreshAs('USER'),
  })
  await logout()
  assert.equal(calls.at(-1).headers.Authorization, `Bearer ${tokenFor('1', 'USER', 1)}`)
  assert.equal(session.getState().reason, 'logout')
  assert.deepEqual(listDrafts(null), [])
})

test('부팅 때 USER면 초안을 지우고 서버 로그아웃은 부르지 않는다', async () => {
  draft()
  serve({ '/auth/token/refresh': refreshAs('USER') })
  await restoreSession()
  assert.deepEqual(listDrafts(null), [])
  assert.equal(count('/auth/logout'), 0)
})

test('다른 탭의 signed-out을 받으면 로그아웃 상태가 되고 초안을 지운다', async () => {
  await loginAdmin({})
  const otherTab = new BroadcastChannel('hb-admin-session')
  otherTab.postMessage({ type: 'signed-out' })
  await new Promise(resolve => setTimeout(resolve, 50))
  otherTab.close()
  assert.equal(session.getState().status, 'anonymous')
  assert.deepEqual(listDrafts(null), [])
  assert.equal(count('/auth/logout'), 0)
})

test('30분이 지나야 유휴이고, 기록이 없으면 유휴가 아니다', () => {
  const storage = memoryStorage()
  assert.equal(isIdle(IDLE_LIMIT_MS * 2, storage), false)
  markActive(1000, storage)
  assert.equal(isIdle(1000 + IDLE_LIMIT_MS - 1, storage), false)
  assert.equal(isIdle(1000 + IDLE_LIMIT_MS, storage), true)
})

test('유휴 로그아웃은 서버 로그아웃을 보내고 초안을 남기며, 재발급해도 화면을 다시 열지 않는다', async () => {
  await loginAdmin({
    '/auth/logout': inOrder(() => apiError(401, 'TOKEN_EXPIRED'), ok),
    '/auth/token/refresh': refreshAs('ADMIN'),
  })
  const seen = []
  const unsubscribe = session.subscribe(() => seen.push(session.getState().status))
  await idleLogout()
  unsubscribe()
  assert.equal(count('/auth/logout'), 2)
  assert.equal(seen.includes('authed'), false)
  assert.deepEqual(session.getState(), { status: 'anonymous', user: null, reason: 'idle' })
  assert.equal(listDrafts('1').length, 1)
})

test('30분 뒤에 다시 열면 로그인을 잇지 않고 로그아웃한다', async () => {
  await loginAdmin({ '/auth/logout': ok })
  markActive(Date.now() - IDLE_LIMIT_MS)
  await restoreSession()
  assert.equal(count('/auth/logout'), 1)
  assert.equal(session.getState().reason, 'idle')
})

test('유휴 로그아웃이 실패하면 화면은 닫고, 다음에 열 때 다시 시도한다', async () => {
  await loginAdmin({ '/auth/logout': () => apiError(500, 'INTERNAL_ERROR') })
  markActive(Date.now() - IDLE_LIMIT_MS)
  await idleLogout()
  assert.equal(session.getState().status, 'anonymous')
  assert.equal(session.getState().reason, 'idleFailed')
  assert.equal(isIdle(), true)
})

test('다시 로그인하면 지난 유휴 기록으로 끊지 않는다', async () => {
  markActive(Date.now() - IDLE_LIMIT_MS)
  await loginAdmin({})
  assert.equal(isIdle(), false)
})

