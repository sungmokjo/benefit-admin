import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadDraft } from '../src/lib/draftState.js'
import { writeDraft } from '../src/lib/draftStore.js'
import {
  assertUnchanged, isDocumentsDraft, isStepsDraft, toDocumentRows, toDocumentsBody, toStepsBody, toStepsForm,
} from '../src/pages/policies/policyForms.js'
import { memoryStorage } from './helpers.js'
import { toCreateBody } from '../src/pages/reference/referenceForm.js'

const form = {
  year: '2027', effectiveFrom: '2027-01-01', effectiveTo: '2027-12-31',
  sourceUrl: ' https://example.com/a ', announcedAt: '2026-08-01',
}

test('지원구간 경곗값은 bracket을 보내고 halfAmount는 빼며 숫자로 바꾼다', () => {
  const body = toCreateBody({
    ...form, refType: 'KOSAF_BRACKET_BOUNDARY',
    rows: [{ key: 0, householdSize: '4', bracket: 'GA', amount: '1000', halfAmount: '500' }],
  })
  assert.deepEqual(body.rows, [{ householdSize: 4, bracket: 'GA', amount: 1000 }])
  assert.equal(body.year, 2027)
  assert.equal(body.sourceUrl, 'https://example.com/a')
})

test('기준 중위소득은 bracket 없이, halfAmount는 넣었을 때만 숫자로 보낸다', () => {
  const body = toCreateBody({
    ...form, refType: 'MEDIAN_INCOME',
    rows: [
      { key: 0, householdSize: '1', bracket: '', amount: '1000', halfAmount: '' },
      { key: 1, householdSize: '2', bracket: '', amount: '2000', halfAmount: '1000' },
    ],
  })
  assert.deepEqual(body.rows, [{ householdSize: 1, amount: 1000 }, { householdSize: 2, halfAmount: 1000, amount: 2000 }])
})

const saved = (operator, value) => ({
  documentId: 3, requirement: 'CONDITIONAL', conditionText: '조건', validityText: null, govCheck: true,
  needsAgencyCheck: true, sourceText: '원문', conditionRule: { field: 'f', operator, value },
})

test('조회한 서류를 손대지 않고 저장하면 판정 값의 타입까지 그대로 보낸다', () => {
  const documents = [
    saved('EQ', true), saved('EQ', 'true'), saved('NE', 3), saved('GTE', 19),
    saved('IN', [1, 2]), saved('NOT_IN', ['a,b', 'c']), saved('EQ', ' 앞 공백'),
  ]
  assert.deepEqual(toDocumentsBody(toDocumentRows(documents)), { documents })
})

test('고친 판정 값은 원래 타입을 따르고, 새 규칙의 true는 참·거짓이다', () => {
  const edit = (document, ruleValue) =>
    toDocumentsBody([{ ...toDocumentRows([document])[0], ruleValue }]).documents[0].conditionRule.value
  assert.equal(edit(saved('EQ', true), 'false'), false)
  assert.equal(edit(saved('EQ', 'Y'), 'true'), 'true')
  assert.equal(edit(saved('EQ', 3), '4'), 4)
  assert.deepEqual(edit(saved('IN', [1]), '1, 2'), [1, 2])
  const added = { ...toDocumentRows([])[0], documentId: '1', requirement: 'CONDITIONAL', ruleField: 'f', ruleOperator: 'EQ', ruleValue: 'true' }
  assert.equal(toDocumentsBody([added]).documents[0].conditionRule.value, true)
})

test('조회한 신청 절차를 손대지 않고 저장하면 게시 여부까지 그대로 보낸다', () => {
  const current = { steps: [{ no: 1, text: '할 일', sourceUrl: 'https://example.com' }], afterApply: ['하나', '둘'], verified: true }
  const form = toStepsForm(current)
  assert.deepEqual(toStepsBody(form.steps, form.afterApply, form.verified), current)
})

test('모두 지운 상태의 초안도 되살리고, 모양이 다른 초안은 버린다', () => {
  for (const [template, value] of [[isDocumentsDraft, { rows: [] }], [isStepsDraft, { steps: [], afterApply: '', verified: false }]]) {
    const storage = memoryStorage()
    writeDraft('1', 'x', { value, base: null, send: '' }, storage)
    assert.deepEqual(loadDraft('1', 'x', null, storage, template).value, value)
    writeDraft('1', 'x', { value: { rows: [{}], steps: [{}] }, base: null, send: '' }, storage)
    assert.equal(loadDraft('1', 'x', null, storage, template).isRestored, false)
  }
})

test('판정 항목·연산자·값 중 하나라도 있으면 규칙을 지우지 않고 보낸다', () => {
  const row = toDocumentRows([saved('EQ', true)])[0]
  const rule = change => toDocumentsBody([{ ...row, ...change }]).documents[0].conditionRule
  assert.deepEqual(rule({ ruleField: '' }), { field: '', operator: 'EQ', value: true })
  assert.notEqual(rule({ ruleOperator: '' }), null)
  assert.equal(rule({ ruleField: ' ', ruleOperator: '', ruleValue: ' ' }), null)
})

test('크기 비교 값이 공백뿐이면 0이 아니라 null을 보낸다', () => {
  const row = { ...toDocumentRows([saved('GTE', 19)])[0], ruleValue: '  ' }
  assert.equal(toDocumentsBody([row]).documents[0].conditionRule.value, null)
})

test('저장 직전 조회가 다르거나 실패하면 저장을 멈춘다', async () => {
  await assertUnchanged(async () => [1], [1])
  await assert.rejects(assertUnchanged(async () => [2], [1]), { code: 'CHANGED_ELSEWHERE' })
  await assert.rejects(assertUnchanged(() => Promise.reject(new Error('x')), [1]), { code: 'PRECHECK_FAILED' })
})

