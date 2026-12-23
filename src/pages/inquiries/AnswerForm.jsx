import { useState } from 'react'
import { inquiryApi } from '../../api/adminApi.js'
import AlertBox from '../../components/AlertBox.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import DraftNotice from '../../components/DraftNotice.jsx'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import Field from '../../components/Field.jsx'
import useDraft from '../../hooks/useDraft.js'
import useSubmit from '../../hooks/useSubmit.js'

const MAX_LENGTH = 5000

export default function AnswerForm({ inquiry, onSaved }) {
  const { value: answer, setValue: setAnswer, send, notice } = useDraft(
    `inquiry-answer:${inquiry.inquiryId}`,
    () => inquiry.answer ?? '',
    { answer: inquiry.answer ?? '', answeredAt: inquiry.answeredAt ?? '' },
  )
  const [isConfirming, setConfirming] = useState(false)
  const [savedTitle, setSavedTitle] = useState('')
  const { submit, isSubmitting, error } = useSubmit()
  const isAnswered = inquiry.status === 'ANSWERED'

  function handleReview(event) {
    event.preventDefault()
    setSavedTitle('')
    setConfirming(true)
  }

  async function handleConfirm() {
    const title = isAnswered ? '답변을 저장했어요' : '답변을 보냈어요'
    const result = await submit(() => send(() => inquiryApi.answer(inquiry.inquiryId, answer)))
    setConfirming(false)
    if (result.ok) setSavedTitle(title)
    if (result.ok || result.error?.status === 409) onSaved()
  }

  return (
    <form className="panel" onSubmit={handleReview}>
      <h2>{isAnswered ? '답변 수정' : '답변 작성'}</h2>
      {savedTitle && <AlertBox tone="ok" title={savedTitle} />}
      <DraftNotice notice={notice}>
        <p>지금 서버의 답변</p>
        <p className="quote plain-text">{inquiry.answer || '(답변 없음)'}</p>
      </DraftNotice>
      <ErrorAlert error={error} title="답변을 저장하지 못했어요" visibleFields={['answer']}
        unknownHint="다시 보내기 전에 목록에서 반영 여부를 확인해 주세요." />
      <Field label="답변" name="answer" errors={error?.fieldErrors} hint={`${answer.length} / ${MAX_LENGTH}자`}>
        {props => <textarea {...props} rows={10} maxLength={MAX_LENGTH} required value={answer} onChange={event => setAnswer(event.target.value)} />}
      </Field>
      <div className="actions">
        <button type="submit" className="button button-primary" disabled={!answer.trim() || isSubmitting}>
          {isAnswered ? '수정 내용 확인하기' : '답변 내용 확인하기'}
        </button>
      </div>
      {isConfirming && (
        <ConfirmDialog title={isAnswered ? '답변을 수정할까요?' : '답변을 보낼까요?'} confirmLabel={isAnswered ? '수정하기' : '답변 보내기'}
          isSubmitting={isSubmitting} onClose={() => setConfirming(false)} onConfirm={handleConfirm}>
          <p>{isAnswered ? '사용자에게 보이는 답변이 바뀌어요.' : '사용자에게 알림이 가고, 보낸 뒤에는 취소할 수 없어요.'}</p>
          <p className="quote plain-text">{answer}</p>
        </ConfirmDialog>
      )}
    </form>
  )
}
