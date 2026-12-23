import AlertBox from './AlertBox.jsx'

// 버튼이 사라진 뒤에도 포커스를 잃지 않게 폼의 첫 입력칸으로 옮깁니다.
function runAndFocusInput(event, action) {
  const form = event.currentTarget.closest('form')
  action()
  setTimeout(() => form?.querySelector('select, input:not([type=radio]), textarea')?.focus())
}

// children: 초안을 쓴 뒤 서버 값이 바뀌었을 때 보여 줄 현재 값.
export default function DraftNotice({ notice, children }) {
  const { isRestored, isStale, isSendUnknown, isRemoved, onDiscard, onUndo } = notice
  if (isRemoved) {
    return (
      <AlertBox tone="info" title="불러온 글을 지웠어요">
        <button type="button" className="button" onClick={event => runAndFocusInput(event, onUndo)}>되돌리기</button>
      </AlertBox>
    )
  }
  if (!isRestored && !isStale && !isSendUnknown) return null
  return (
    <AlertBox tone={isStale || isSendUnknown ? 'warn' : 'info'}
      title={isStale ? '이 글을 쓴 뒤에 서버의 내용이 바뀌었어요' : isSendUnknown ? '이미 보냈을 수 있어요' : '작성하던 글을 불러왔어요'}>
      {isSendUnknown && <p>{isStale && '이미 보냈을 수 있어요. '}목록에서 반영 여부를 확인한 뒤 다시 보내 주세요.</p>}
      {isStale && children}
      <button type="button" className="button" onClick={event => runAndFocusInput(event, onDiscard)}>불러온 글 지우기</button>
    </AlertBox>
  )
}
