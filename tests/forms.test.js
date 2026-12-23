import assert from 'node:assert/strict'
import { test } from 'node:test'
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
