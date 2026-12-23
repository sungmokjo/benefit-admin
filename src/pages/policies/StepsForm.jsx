import { useState } from 'react'
import { policyApi } from '../../api/adminApi.js'
import AlertBox from '../../components/AlertBox.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import DraftNotice from '../../components/DraftNotice.jsx'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import Field from '../../components/Field.jsx'
import useDraft from '../../hooks/useDraft.js'
import useSubmit from '../../hooks/useSubmit.js'
import { assertUnchanged, emptyStep, isStepsDraft, toStepsBody, toStepsForm } from './policyForms.js'

// saved: 지금 저장된 절차(게시 전 초안 포함). 저장은 전체를 교체하므로 이 값으로 채운 폼에서만 고칩니다.
export default function StepsForm({ policyId, saved, isReloading, onSaved }) {
  const current = { steps: saved.steps, afterApply: saved.afterApply, verified: saved.verified }
  const { value: { steps, afterApply, verified }, setValue, send, notice } = useDraft(
    `policy-steps:${policyId}`,
    () => toStepsForm(current),
    current,
    isStepsDraft,
  )
  const [isConfirming, setConfirming] = useState(false)
  const [isSaved, setSaved] = useState(false)
  const { submit, isSubmitting, error } = useSubmit()

  function change(next) {
    setSaved(false)
    setValue(next)
  }
  const set = (key, next) => change(form => ({ ...form, [key]: next }))
  const setSteps = next => change(form => ({ ...form, steps: next(form.steps) }))
  const bind = (step, key) => ({
    value: step[key],
    onChange: event => setSteps(list => list.map(entry => (entry.key === step.key ? { ...entry, [key]: event.target.value } : entry))),
  })

  function addStep() {
    const step = emptyStep(Math.max(-1, ...steps.map(entry => entry.key)) + 1)
    setSteps(list => [...list, step])
  }

  function handleReview(event) {
    event.preventDefault()
    setSaved(false)
    setConfirming(true)
  }

  async function handleConfirm() {
    const result = await submit(async () => {
      await assertUnchanged(async () => {
        const { data } = await policyApi.applicationSteps(policyId)
        return { steps: data.steps, afterApply: data.afterApply, verified: data.verified }
      }, current)
      return send(() => policyApi.saveApplicationSteps(policyId, toStepsBody(steps, afterApply, verified)))
    })
    setConfirming(false)
    if (!result.ok) {
      if (result.error.code === 'CHANGED_ELSEWHERE') {
        // 고치지 않은 폼도 작성 당시 값을 남겨야 '내용이 바뀌었어요' 안내가 뜹니다.
        setValue(form => form)
        onSaved()
      }
      return
    }
    setSaved(true)
    onSaved()
  }

  return (
    <form className="panel" onSubmit={handleReview}>
      <h2>신청 절차 고치기</h2>
      <p className="muted">저장하면 아래 내용이 기존 절차 전체를 대신해요.</p>
      <fieldset className="stack" disabled={isReloading}>
        {isSaved && <AlertBox tone="ok" title="신청 절차를 저장했어요" />}
        <DraftNotice notice={notice}><p>위의 저장된 절차와 비교해 주세요.</p></DraftNotice>
        <ErrorAlert error={error} title="저장하지 못했어요" unknownHint="화면을 새로고침해 저장된 절차를 확인해 주세요." />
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
                <button type="button" className="button" onClick={() => setSteps(list => list.filter(entry => entry.key !== step.key))}>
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
          {props => <textarea {...props} rows={3} value={afterApply} onChange={event => set('afterApply', event.target.value)} />}
        </Field>
        <div className="choices">
          <label><input type="checkbox" checked={verified} onChange={event => set('verified', event.target.checked)} />검수를 마쳐 사용자에게 게시</label>
        </div>
        <div className="actions">
          <button type="submit" className="button button-primary" disabled={isSubmitting}>저장 내용 확인하기</button>
        </div>
      </fieldset>
      {isConfirming && (
        <ConfirmDialog title="신청 절차를 바꿀까요?" confirmLabel="저장하기" tone="danger" isSubmitting={isSubmitting}
          onClose={() => setConfirming(false)} onConfirm={handleConfirm}>
          <p>기존 절차와 초안이 {steps.length}단계로 바뀌어요. {verified ? '사용자에게 바로 게시돼요.' : '게시하지 않고 초안으로 저장돼요.'}</p>
          {notice.isStale && <p>작성하는 사이 저장된 절차가 바뀌었어요. 저장하면 바뀐 내용이 사라질 수 있어요.</p>}
        </ConfirmDialog>
      )}
    </form>
  )
}
