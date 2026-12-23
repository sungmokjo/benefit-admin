import { useId, useRef, useState } from 'react'
import { policyApi } from '../../api/adminApi.js'
import AlertBox from '../../components/AlertBox.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import Field from '../../components/Field.jsx'
import { BLOCKED_ACTIONS } from '../../config/blockedActions.js'
import { CONDITION_OPERATORS, DOCUMENT_MASTERS, DOCUMENT_REQUIREMENTS } from '../../config/serverEnums.js'
import useSubmit from '../../hooks/useSubmit.js'
import { emptyDocument, toDocumentsBody } from './policyForms.js'

export default function DocumentsForm({ policyId }) {
  const nextKey = useRef(1)
  const [rows, setRows] = useState(() => [emptyDocument(0)])
  const [isConfirming, setConfirming] = useState(false)
  const [isSaved, setSaved] = useState(false)
  const { submit, isSubmitting, error } = useSubmit()
  const blockedReason = BLOCKED_ACTIONS.saveDocuments
  const reasonId = useId()

  const update = (rowKey, key, value) => setRows(current => current.map(row => (row.key === rowKey ? { ...row, [key]: value } : row)))
  const bind = (row, key) => ({ value: row[key], onChange: event => update(row.key, key, event.target.value) })
  const check = (row, key) => ({ checked: row[key], onChange: event => update(row.key, key, event.target.checked) })

  function addRow() {
    const row = emptyDocument(nextKey.current++)
    setRows(current => [...current, row])
  }

  function handleReview(event) {
    event.preventDefault()
    setSaved(false)
    setConfirming(true)
  }

  async function handleConfirm() {
    const result = await submit(() => policyApi.saveDocuments(policyId, toDocumentsBody(rows)))
    setConfirming(false)
    if (result.ok) setSaved(true)
  }

  return (
    <form className="panel" onSubmit={handleReview}>
      <h2>서류 새로 정리하기</h2>
      <p className="muted">저장하면 아래 목록이 정책의 서류 전체를 대신해요.</p>
      {blockedReason && (
        <div id={reasonId}>
          <AlertBox tone="info" title="지금은 저장할 수 없어 입력을 막아 뒀어요">{blockedReason}</AlertBox>
        </div>
      )}
      <fieldset className="stack" disabled={!!blockedReason} aria-describedby={blockedReason ? reasonId : undefined}>
        {isSaved && <AlertBox tone="ok" title="서류를 저장했어요" />}
        <ErrorAlert error={error} title="저장하지 못했어요" unknownHint="서류 목록을 다시 확인해 주세요." />
        {rows.map((row, index) => (
          <fieldset key={row.key}>
            <legend>서류 {index + 1}</legend>
            <div className="row-card">
              <div className="grid-form">
                <Field label="서류" name={`documents[${index}].documentId`} errors={error?.fieldErrors}>
                  {props => (
                    <select {...props} required {...bind(row, 'documentId')}>
                      <option value="">선택</option>
                      {DOCUMENT_MASTERS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  )}
                </Field>
                <Field label="구분" name={`documents[${index}].requirement`} errors={error?.fieldErrors}>
                  {props => <select {...props} {...bind(row, 'requirement')}>{DOCUMENT_REQUIREMENTS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select>}
                </Field>
                <Field label="유효 기간 안내(선택)" name={`documents[${index}].validityText`} errors={error?.fieldErrors}>
                  {props => <input {...props} maxLength={200} {...bind(row, 'validityText')} />}
                </Field>
              </div>
              <Field label="원문 문구" name={`documents[${index}].sourceText`} errors={error?.fieldErrors}>
                {props => <textarea {...props} required rows={2} maxLength={1000} {...bind(row, 'sourceText')} />}
              </Field>
              <Field label="조건 안내(선택)" name={`documents[${index}].conditionText`} errors={error?.fieldErrors}>
                {props => <input {...props} maxLength={500} {...bind(row, 'conditionText')} />}
              </Field>
              {row.requirement === 'CONDITIONAL' && (
                <div className="grid-form">
                  <Field label="판정 항목(선택)" name={`documents[${index}].conditionRule.field`} errors={error?.fieldErrors}>
                    {props => <input {...props} maxLength={100} {...bind(row, 'ruleField')} />}
                  </Field>
                  <Field label="연산자" name={`documents[${index}].conditionRule.operator`} errors={error?.fieldErrors}>
                    {props => (
                      <select {...props} required={!!row.ruleField} {...bind(row, 'ruleOperator')}>
                        <option value="">선택</option>
                        {CONDITION_OPERATORS.map(item => <option key={item} value={item}>{item}</option>)}
                      </select>
                    )}
                  </Field>
                  <Field label="값" name={`documents[${index}].conditionRule.value`} errors={error?.fieldErrors} hint="IN·NOT_IN은 쉼표로 구분">
                    {props => <input {...props} required={!!row.ruleField} {...bind(row, 'ruleValue')} />}
                  </Field>
                </div>
              )}
              <div className="choices">
                <label><input type="checkbox" {...check(row, 'govCheck')} />행정정보 확인 대상</label>
                <label><input type="checkbox" {...check(row, 'needsAgencyCheck')} />기관 확인 필요</label>
              </div>
              <div className="actions">
                <button type="button" className="button" onClick={() => setRows(current => current.filter(entry => entry.key !== row.key))}>
                  서류 {index + 1} 삭제
                </button>
              </div>
            </div>
          </fieldset>
        ))}
        <div className="actions">
          <button type="button" className="button" disabled={rows.length >= 50} onClick={addRow}>서류 추가</button>
        </div>
        <div className="actions">
          <button type="submit" className="button button-primary" disabled={isSubmitting}>저장 내용 확인하기</button>
        </div>
      </fieldset>
      {isConfirming && (
        <ConfirmDialog title="서류 전체를 바꿀까요?" confirmLabel="저장하기" tone="danger" isSubmitting={isSubmitting}
          onClose={() => setConfirming(false)} onConfirm={handleConfirm}>
          <p>기존 서류와 판정 규칙이 모두 지워지고 {rows.length}건으로 바뀌어요.</p>
        </ConfirmDialog>
      )}
    </form>
  )
}
