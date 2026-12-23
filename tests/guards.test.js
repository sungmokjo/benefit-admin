import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loginPath } from '../src/auth/guard.js'
import { isAdminRole, readTokenClaims } from '../src/auth/roles.js'
import { formatDateTime, todayInSeoul } from '../src/lib/format.js'
import { safeHttpUrl, safeInternalPath } from '../src/lib/url.js'
import { tokenFor } from './helpers.js'

test('ADMIN만 운영자', () => {
  assert.equal(isAdminRole('ADMIN'), true)
  for (const role of ['USER', 'ROLE_ADMIN', 'ADMIN_EDITOR', '', undefined]) assert.equal(isAdminRole(role), false, String(role))
})

test('토큰의 sub와 role을 읽고, 깨진 토큰은 권한 없음', () => {
  assert.deepEqual(readTokenClaims(tokenFor('7')), { subject: '7', role: 'ADMIN' })
  assert.deepEqual(readTokenClaims('broken'), { subject: '', role: '' })
})

test('redirect는 내부 경로만', () => {
  assert.equal(safeInternalPath('/inquiries?status=ALL'), '/inquiries?status=ALL')
  for (const value of ['//evil.example', 'https://evil.example', '/\\evil.example', '/\t/evil.example', '/login', '/login/', '/login?redirect=%2F', '/a/../login', '/oauth/callback', '/oauth/callback?code=1', '/OAuth/Callback/', '/x/%2e%2e/oauth/callback', '', null]) {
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

test('로그인으로 보낼 때 돌아올 주소', () => {
  assert.equal(loginPath('/inquiries', '?page=1', null), '/login?redirect=%2Finquiries%3Fpage%3D1')
  assert.equal(loginPath('/inquiries', '', 'logout'), '/login')
  assert.equal(loginPath('/', '', null), '/login')
})
