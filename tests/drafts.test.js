import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError } from '../src/api/errors.js'
import { editDraft, isStaleDraft, loadDraft, sendDraft } from '../src/lib/draftState.js'
import { clearDrafts, draftPage, findArrival, listDrafts, readDraft, removeDraft, writeDraft } from '../src/lib/draftStore.js'
import { emptyRow } from '../src/pages/reference/referenceForm.js'
import { memoryStorage } from './helpers.js'

const entry = value => ({ value, base: null, send: '' })
const formId = 'inquiry-answer:10'

test('초안은 저장한 계정에만 돌려준다', () => {
  const storage = memoryStorage()
  writeDraft('1', formId, entry('작성 중'), storage)
  assert.equal(readDraft('1', formId, '', storage).value, '작성 중')
  assert.equal(readDraft('2', formId, '', storage), null)
  assert.equal(readDraft(undefined, formId, '', storage), null)
})

test('전송한 초안만 지우고, 로그아웃하면 초안만 모두 지운다', () => {
  const storage = memoryStorage()
  storage.setItem('other', 'keep')
  writeDraft('1', 'a', entry('x'), storage)
  writeDraft('1', 'b', entry('y'), storage)
  writeDraft('2', 'c', entry('z'), storage)
  removeDraft('1', 'a', storage)
  assert.deepEqual(listDrafts('1', storage), [{ formId: 'b', send: '' }])
  assert.equal(listDrafts(null, storage).length, 2)
  clearDrafts(storage)
  assert.deepEqual(Object.keys(storage), ['other'])
})

test('저장 형태가 다른 낡은 초안은 버린다', () => {
  const template = { rows: [emptyRow(0)] }
  const stale = ['"글자만"', '{', 'null', JSON.stringify(entry({ rows: [] })), JSON.stringify(entry({ rows: [{ key: 0 }] })), JSON.stringify(entry('x'))]
  for (const raw of stale) {
    const storage = memoryStorage()
    storage.setItem('hb-admin-draft:1:reference-new', raw)
    assert.equal(readDraft('1', 'reference-new', template, storage), null, raw)
    assert.deepEqual(Object.keys(storage), [], raw)
  }
})

test('초안을 쓴 뒤 서버 값이 바뀌면 낡은 초안으로 본다', () => {
  const storage = memoryStorage()
  const draft = editDraft(loadDraft('1', formId, '', storage), '내 답변', 'v1')
  writeDraft('1', formId, { value: draft.value, base: draft.base, send: '' }, storage)
  const restored = loadDraft('1', formId, '서버 답변', storage)
  assert.equal(restored.value, '내 답변')
  assert.equal(isStaleDraft(restored, 'v1'), false)
  assert.equal(isStaleDraft(restored, 'v2'), true)
  // 더 고쳐도 처음 바탕을 유지합니다.
  assert.equal(editDraft(restored, '고친 답변', 'v2').base, 'v1')
})

test('전송 결과를 알 수 없으면 표시해 두고, 확실한 실패는 표시하지 않으며, 성공하면 지운다', async () => {
  const storage = memoryStorage()
  const draft = editDraft(loadDraft('1', formId, '', storage), '답변', null)
  const fail = code => () => Promise.reject(new ApiError('x', { code }))
  await sendDraft('1', formId, draft, null, fail('NETWORK_ERROR'), storage)
  assert.equal(loadDraft('1', formId, '', storage).send, 'unknown')
  await sendDraft('1', formId, draft, null, fail('VALIDATION_ERROR'), storage)
  assert.equal(loadDraft('1', formId, '', storage).send, '')
  await sendDraft('1', formId, draft, null, async () => 'ok', storage)
  assert.deepEqual(Object.keys(storage), [])
})

test('보내는 도중 닫힌 초안은 반영 여부를 알 수 없고, 전송 중 지워진 초안은 되살리지 않는다', async () => {
  const storage = memoryStorage()
  writeDraft('1', formId, { value: '답변', base: null, send: 'sending' }, storage)
  assert.equal(loadDraft('1', formId, '', storage).send, 'unknown')
  const draft = loadDraft('1', formId, '', storage)
  await sendDraft('1', formId, draft, null, async () => {
    clearDrafts(storage)
    throw new ApiError('x', { code: 'NETWORK_ERROR' })
  }, storage)
  assert.deepEqual(Object.keys(storage), [])
})

test('이어 쓸 화면은 아는 초안만', () => {
  assert.equal(draftPage('inquiry-answer:10').path, '/inquiries/10')
  assert.equal(draftPage('reference-new').path, '/reference-values/new')
  assert.equal(draftPage('unknown'), null)
})

test("from 없이 '/'로 들어오면 넘어간 화면을 도착으로 보고 이어 쓰기 링크를 준다", () => {
  const storage = memoryStorage()
  writeDraft('1', formId, entry('작성 중'), storage)
  assert.equal(findArrival('1', '/', storage), null)
  assert.deepEqual(findArrival('1', '/inquiries', storage).pages.map(page => page.path), ['/inquiries/10'])
  assert.deepEqual(findArrival('1', '/inquiries/10', storage).pages, [])
})
