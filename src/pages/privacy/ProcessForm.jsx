import { useState } from 'react'
import { suspensionApi } from '../../api/adminApi.js'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import DraftNotice from '../../components/DraftNotice.jsx'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import Field from '../../components/Field.jsx'
import useDraft from '../../hooks/useDraft.js'
import useSubmit from '../../hooks/useSubmit.js'
import { NOT_EXECUTED_NOTICE, SUSPENSION_STATUS } from './status.js'

const MAX_LENGTH = 1000

export default function ProcessForm({ request, onProcessed }) {
  const { value: form, setValue: setForm, send, notice } =
    useDraft(`suspension-process:${request.requestId}`, () => ({ status: '', resultMessage: '' }))
  const { status, resultMessage } = form
  const setStatus = next => setForm(current => ({ ...current, status: next }))
  const setResultMessage = next => setForm(current => ({ ...current, resultMessage: next }))
  const [isConfirming, setConfirming] = useState(false)
  const { submit, isSubmitting, error } = useSubmit()

  function handleReview(event) {
    event.preventDefault()
    setConfirming(true)
  }

  async function handleConfirm() {
    const result = await submit(() => send(() => suspensionApi.process(request.requestId, { status, resultMessage })))
    setConfirming(false)
    // 이미 다른 운영자가 처리했으면(409) 최신 상태를 다시 불러옵니다.
    if (result.ok || result.error?.status === 409) onProcessed(result.error)
  }

  return (
    <form className="panel" onSubmit={handleReview}>
      <h2>처리 결과 기록</h2>
      <DraftNotice notice={notice} />
      <ErrorAlert error={error} title="처리 결과를 기록하지 못했어요" visibleFields={['status', 'resultMessage']}
        unknownHint="다시 보내기 전에 목록에서 반영 여부를 확인해 주세요." />
      <fieldset>
        <legend>처리 결과</legend>
        <div className="choices">
          {['COMPLETED', 'REJECTED'].map(value => (
            <label key={value}>
              <input type="radio" name="status" value={value} required checked={status === value} onChange={() => setStatus(value)} />
              {SUSPENSION_STATUS[value].label}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="사용자에게 보여 줄 안내" name="resultMessage" errors={error?.fieldErrors} hint={`${resultMessage.length} / ${MAX_LENGTH}자`}>
        {props => <textarea {...props} rows={6} maxLength={MAX_LENGTH} required value={resultMessage} onChange={event => setResultMessage(event.target.value)} />}
      </Field>
      <div className="actions">
        <button type="submit" className="button button-primary" disabled={!status || !resultMessage.trim() || isSubmitting}>처리 결과 확인하기</button>
      </div>
      {isConfirming && (
        <ConfirmDialog title={`'${SUSPENSION_STATUS[status].label}'(으)로 기록할까요?`} confirmLabel="처리 결과 기록하기"
          tone={status === 'REJECTED' ? 'danger' : 'primary'} isSubmitting={isSubmitting}
          onClose={() => setConfirming(false)} onConfirm={handleConfirm}>
          <p>기록한 결과는 되돌리거나 고칠 수 없어요.</p>
          <p>{NOT_EXECUTED_NOTICE}</p>
          <p className="quote plain-text">{resultMessage}</p>
        </ConfirmDialog>
      )}
    </form>
  )
}
