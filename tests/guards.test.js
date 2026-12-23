import assert from 'node:assert/strict'
import { test } from 'node:test'
import { can, homePath, PERMISSION, readTokenClaims } from '../src/auth/roles.js'
import { formatDateTime, todayInSeoul } from '../src/lib/format.js'
import { safeHttpUrl, safeInternalPath } from '../src/lib/url.js'

test('역할별 권한과 첫 화면', () => {
  assert.equal(homePath(['ROLE_ADMIN_EDITOR']), '/inquiries')
  assert.equal(homePath(['ROLE_ADMIN_APPROVER']), '/reference-values')
  assert.equal(homePath(['ROLE_ADMIN_MANAGER']), null)
  assert.equal(homePath(['ROLE_MEMBER']), null)
  assert.equal(can(['ADMIN_APPROVER'], PERMISSION.edit), false)
  assert.equal(can(['ADMIN_APPROVER'], PERMISSION.viewReference), true)
  assert.equal(can(['ADMIN_EDITOR'], PERMISSION.approve), false)
  assert.equal(can(['ADMIN'], PERMISSION.approve), true)
  assert.equal(can(undefined, PERMISSION.edit), false)
})

test('토큰의 roles를 읽고, 깨진 토큰은 권한 없음', () => {
  const payload = Buffer.from(JSON.stringify({ sub: '7', name: '가나', roles: ['ROLE_ADMIN_EDITOR'] })).toString('base64url')
  assert.deepEqual(readTokenClaims(`h.${payload}.s`), { subject: '7', name: '가나', roles: ['ADMIN_EDITOR'] })
  assert.deepEqual(readTokenClaims('broken').roles, [])
})

test('redirect는 내부 경로만', () => {
  assert.equal(safeInternalPath('/inquiries?status=ALL'), '/inquiries?status=ALL')
  for (const value of ['//evil.example', 'https://evil.example', '/\\evil.example', '/\t/evil.example', '/login', '/login/otp', '', null]) {
    assert.equal(safeInternalPath(value), null, String(value))
  }
})

test('외부 링크는 http/https만', () => {
  assert.equal(safeHttpUrl('https://example.com/a'), 'https://example.com/a')
  for (const value of ['javascript:alert(1)', 'data:text/html,x', '/relative', undefined]) assert.equal(safeHttpUrl(value), null)
})

test('날짜는 문자열 그대로, 오늘은 서울 기준', () => {
  assert.equal(formatDateTime('2026-12-22T23:30:00+09:00'), '2026-12-22 23:30')
  assert.equal(todayInSeoul(new Date('2026-12-22T15:30:00Z')), '2026-12-23')
})
