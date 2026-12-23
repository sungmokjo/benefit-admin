import AlertBox from './AlertBox.jsx'
import { errorMessage, isOutcomeUnknown } from '../api/errors.js'

// 요청 실패 안내. visibleFields에 있는 필드 오류는 입력칸에서 보여 주므로 여기서는 뺍니다.
export default function ErrorAlert({ error, title = '요청을 처리하지 못했어요', visibleFields = [], unknownHint }) {
  if (!error) return null
  const rest = (error.fieldErrors ?? []).filter(item => !visibleFields.includes(item.field))
  const unknown = unknownHint && isOutcomeUnknown(error)
  return (
    <AlertBox tone="warn" title={unknown ? '반영됐는지 알 수 없어요' : title}>
      <p>{errorMessage(error)}</p>
      {unknown && <p>{unknownHint}</p>}
      {rest.length > 0 && (
        <ul>{rest.map(item => <li key={`${item.field}-${item.reason}`}>{item.field}: {item.message}</li>)}</ul>
      )}
      {error.traceId && <p className="muted">문의 번호 {error.traceId}</p>}
    </AlertBox>
  )
}
