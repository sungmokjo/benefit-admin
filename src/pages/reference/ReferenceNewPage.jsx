import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { referenceApi } from '../../api/adminApi.js'
import AlertBox from '../../components/AlertBox.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import DraftNotice from '../../components/DraftNotice.jsx'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import Field from '../../components/Field.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { KOSAF_BRACKETS, labelOf, REFERENCE_TYPES } from '../../config/serverEnums.js'
import useDraft from '../../hooks/useDraft.js'
import useSubmit from '../../hooks/useSubmit.js'
import { formatAmount } from '../../lib/format.js'
import { emptyRow, toCreateBody } from './referenceForm.js'

const FORM_FIELDS = ['refType', 'year', 'effectiveFrom', 'effectiveTo', 'sourceUrl', 'announcedAt']
const ROW_FIELDS = ['householdSize', 'bracket', 'amount', 'halfAmount']

export default function ReferenceNewPage() {
  const navigate = useNavigate()
  const { value: form, setValue: setForm, send, notice } = useDraft('reference-new', () => ({
    refType: REFERENCE_TYPES[0].value, year: '', effectiveFrom: '', effectiveTo: '', sourceUrl: '', announcedAt: '',
    rows: [emptyRow(0)],
  }))
  const [isConfirming, setConfirming] = useState(false)
  const { submit, isSubmitting, error } = useSubmit()
  const isBracketed = form.refType === 'KOSAF_BRACKET_BOUNDARY'
  const errors = error?.fieldErrors
  const visibleFields = [...FORM_FIELDS, ...form.rows.flatMap((_, index) => ROW_FIELDS.map(key => `rows[${index}].${key}`))]

  const bind = key => ({ value: form[key], onChange: event => setForm(current => ({ ...current, [key]: event.target.value })) })
  const bindRow = (row, key) => ({
    value: row[key],
    onChange: event => setForm(current => ({
      ...current,
      rows: current.rows.map(entry => (entry.key === row.key ? { ...entry, [key]: event.target.value } : entry)),
    })),
  })

  function addRow() {
    // 초안에서 불러온 행과 key가 겹치지 않게 가장 큰 값 다음을 씁니다.
    const row = emptyRow(Math.max(...form.rows.map(entry => entry.key)) + 1)
    setForm(current => ({ ...current, rows: [...current.rows, row] }))
  }

  function removeRow(rowKey) {
    setForm(current => ({ ...current, rows: current.rows.filter(entry => entry.key !== rowKey) }))
  }

  function handleReview(event) {
    event.preventDefault()
    setConfirming(true)
  }

  async function handleConfirm() {
    const result = await submit(() => send(() => referenceApi.create(toCreateBody(form))))
    setConfirming(false)
    if (result.ok) {
      navigate(`/reference-values/${result.value.data.referenceId}`, { state: { isCreated: true } })
    }
  }

  return (
    <>
      <PageHeader title="기준값 등록" description="등록하면 승인 대기 상태가 돼요."
        crumbs={[{ label: '기준값', to: '/reference-values' }, { label: '등록' }]} />
      <form className="stack" onSubmit={handleReview}>
        <AlertBox title="등록한 금액은 다시 볼 수 없어요">
          조회 API가 없고 등록한 값을 지우거나 고칠 수도 없어요. 고시 원문과 비교한 뒤 등록해 주세요.
        </AlertBox>
        <DraftNotice notice={notice} />
        <ErrorAlert error={error} title="등록하지 못했어요" visibleFields={visibleFields}
          unknownHint="다시 등록하기 전에 기준값 목록을 확인해 주세요. 같은 값이 두 번 등록될 수 있어요." />
        <div className="grid-form">
          <Field label="유형" name="refType" errors={errors}>
            {props => <select {...props} {...bind('refType')}>{REFERENCE_TYPES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select>}
          </Field>
          <Field label="연도" name="year" errors={errors}>
            {props => <input {...props} type="number" min="2000" max="2100" required {...bind('year')} />}
          </Field>
          <Field label="적용 시작일" name="effectiveFrom" errors={errors}>
            {props => <input {...props} type="date" required {...bind('effectiveFrom')} />}
          </Field>
          <Field label="적용 종료일" name="effectiveTo" errors={errors}>
            {props => <input {...props} type="date" required min={form.effectiveFrom || undefined} {...bind('effectiveTo')} />}
          </Field>
          <Field label="고시일" name="announcedAt" errors={errors}>
            {props => <input {...props} type="date" required {...bind('announcedAt')} />}
          </Field>
          <Field label="출처 주소" name="sourceUrl" errors={errors}>
            {props => <input {...props} type="url" required pattern="https?://.+" placeholder="https://" {...bind('sourceUrl')} />}
          </Field>
        </div>
        {form.rows.map((row, index) => (
          <fieldset key={row.key}>
            <legend>행 {index + 1}</legend>
            <div className="row-card">
              <div className="grid-form">
                <Field label="가구원 수" name={`rows[${index}].householdSize`} errors={errors}>
                  {props => <input {...props} type="number" min="1" max="10" required {...bindRow(row, 'householdSize')} />}
                </Field>
                {isBracketed && (
                  <Field label="지원구간" name={`rows[${index}].bracket`} errors={errors}>
                    {props => (
                      <select {...props} required {...bindRow(row, 'bracket')}>
                        <option value="">선택</option>
                        {KOSAF_BRACKETS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
                      </select>
                    )}
                  </Field>
                )}
                <Field label="금액(원/월)" name={`rows[${index}].amount`} errors={errors} hint={row.amount && formatAmount(Number(row.amount))}>
                  {props => <input {...props} type="number" min="1" step="1" required {...bindRow(row, 'amount')} />}
                </Field>
                {!isBracketed && (
                  <Field label="50% 금액(선택)" name={`rows[${index}].halfAmount`} errors={errors} hint={row.halfAmount && formatAmount(Number(row.halfAmount))}>
                    {props => <input {...props} type="number" min="1" step="1" {...bindRow(row, 'halfAmount')} />}
                  </Field>
                )}
              </div>
              {form.rows.length > 1 && (
                <div className="actions">
                  <button type="button" className="button" onClick={() => removeRow(row.key)}>행 {index + 1} 삭제</button>
                </div>
              )}
            </div>
          </fieldset>
        ))}
        <div className="actions">
          <button type="button" className="button" onClick={addRow}>행 추가</button>
          <button type="submit" className="button button-primary" disabled={isSubmitting}>등록 내용 확인하기</button>
        </div>
      </form>
      {isConfirming && (
        <ConfirmDialog title="이 기준값을 등록할까요?" confirmLabel="등록하기" isSubmitting={isSubmitting}
          onClose={() => setConfirming(false)} onConfirm={handleConfirm}>
          <dl className="meta-list">
            <dt>유형</dt><dd>{labelOf(REFERENCE_TYPES, form.refType)} {form.year}</dd>
            <dt>적용 기간</dt><dd>{form.effectiveFrom} ~ {form.effectiveTo}</dd>
            <dt>고시일</dt><dd>{form.announcedAt}</dd>
            <dt>출처</dt><dd className="mono">{form.sourceUrl}</dd>
          </dl>
          <ul>
            {form.rows.map(row => (
              <li key={row.key}>
                {row.householdSize}인{isBracketed ? ` ${labelOf(KOSAF_BRACKETS, row.bracket)}` : ''} {formatAmount(Number(row.amount))}
                {!isBracketed && row.halfAmount ? ` (50% ${formatAmount(Number(row.halfAmount))})` : ''}
              </li>
            ))}
          </ul>
          <p>등록한 뒤에는 고치거나 지울 수 없어요.</p>
        </ConfirmDialog>
      )}
    </>
  )
}
