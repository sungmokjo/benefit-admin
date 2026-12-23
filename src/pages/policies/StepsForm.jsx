import { useId, useRef, useState } from 'react'
import { policyApi } from '../../api/adminApi.js'
import AlertBox from '../../components/AlertBox.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import Field from '../../components/Field.jsx'
import { BLOCKED_ACTIONS } from '../../config/blockedActions.js'
import useSubmit from '../../hooks/useSubmit.js'
import { toStepsBody } from './policyForms.js'

const emptyStep = key => ({ key, text: '', sourceUrl: '' })

export default function StepsForm({ policyId }) {
  const nextKey = useRef(1)
  const [steps, setSteps] = useState(() => [emptyStep(0)])
  const [afterApply, setAfterApply] = useState('')
  const [isVerified, setVerified] = useState(false)
  const [isConfirming, setConfirming] = useState(false)
  const [isSaved, setSaved] = useState(false)
  const { submit, isSubmitting, error } = useSubmit()
  const blockedReason = BLOCKED_ACTIONS.saveApplicationSteps
  const reasonId = useId()

  const bind = (step, key) => ({
    value: step[key],
    onChange: event => setSteps(current => current.map(entry => (entry.key === step.key ? { ...entry, [key]: event.target.value } : entry))),
  })

  function addStep() {
    const step = emptyStep(nextKey.current++)
    setSteps(current => [...current, step])
  }

  function handleReview(event) {
    event.preventDefault()
    setSaved(false)
    setConfirming(true)
  }

  async function handleConfirm() {
    const result = await submit(() => policyApi.saveApplicationSteps(policyId, toStepsBody(steps, afterApply, isVerified)))
    setConfirming(false)
    if (result.ok) setSaved(true)
  }

  return (
    <form className="panel" onSubmit={handleReview}>
      <h2>신청 절차 새로 정리하기</h2>
      <p className="muted">저장하면 아래 내용이 기존 절차 전체를 대신해요.</p>
      {blockedReason && (
        <div id={reasonId}>
          <AlertBox tone="info" title="지금은 저장할 수 없어 입력을 막아 뒀어요">{blockedReason}</AlertBox>
        </div>
      )}
      <fieldset className="stack" disabled={!!blockedReason} aria-describedby={blockedReason ? reasonId : undefined}>
        {isSaved && <AlertBox tone="ok" title="신청 절차를 저장했어요" />}
        <ErrorAlert error={error} title="저장하지 못했어요" unknownHint="신청 절차를 다시 확인해 주세요." />
        {steps.map((step, index) => (
          <fieldset key={step.key}>
            <legend>{index + 1}단계</legend>
            <div className="row-card">
              <Field label="할 일" name={`steps[${index}].text`} errors={error?.fieldErrors}>
                {props => <textarea {...props} required rows={2} maxLength={1000} {...bind(step, 'text')} />}
              </Field>
              <Field label="출처 주소" name={`steps[${index}].sourceUrl`} errors={error?.fieldErrors}>
                {props => <input {...props} type="url" required pattern="https?://.+" maxLength={1000} placeholder="https://" {...bind(step, 'sourceUrl')} />}
              </Field>
              <div className="actions">
                <button type="button" className="button" onClick={() => setSteps(current => current.filter(entry => entry.key !== step.key))}>
                  {index + 1}단계 삭제
                </button>
              </div>
            </div>
          </fieldset>
        ))}
        <div className="actions">
          <button type="button" className="button" disabled={steps.length >= 30} onClick={addStep}>단계 추가</button>
        </div>
        <Field label="신청 후 과정(선택, 한 줄에 하나)" name="afterApply" errors={error?.fieldErrors}>
          {props => <textarea {...props} rows={3} value={afterApply} onChange={event => setAfterApply(event.target.value)} />}
        </Field>
        <div className="choices">
          <label><input type="checkbox" checked={isVerified} onChange={event => setVerified(event.target.checked)} />검수를 마쳐 사용자에게 게시</label>
        </div>
        <div className="actions">
          <button type="submit" className="button button-primary" disabled={isSubmitting}>저장 내용 확인하기</button>
        </div>
      </fieldset>
      {isConfirming && (
        <ConfirmDialog title="신청 절차를 바꿀까요?" confirmLabel="저장하기" tone="danger" isSubmitting={isSubmitting}
          onClose={() => setConfirming(false)} onConfirm={handleConfirm}>
          <p>기존 절차와 초안이 {steps.length}단계로 바뀌어요. {isVerified ? '사용자에게 바로 게시돼요.' : '게시하지 않고 초안으로 저장돼요.'}</p>
        </ConfirmDialog>
      )}
    </form>
  )
}
