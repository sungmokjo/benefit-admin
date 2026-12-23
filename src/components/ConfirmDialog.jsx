import { useId, useLayoutEffect, useRef } from 'react'

// 네이티브 dialog라 포커스 가두기·Esc·닫은 뒤 포커스 복귀를 브라우저가 처리합니다.
export default function ConfirmDialog({ title, confirmLabel, cancelLabel = '닫기', tone = 'primary', isSubmitting, onConfirm, onClose, children }) {
  const ref = useRef(null)
  const titleId = useId()

  // layout effect라 dialog가 DOM에 남아 있을 때 닫습니다. 닫은 뒤에는 연 버튼으로 포커스를 돌립니다.
  useLayoutEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement
    if (!dialog.open) dialog.showModal()
    return () => {
      dialog.close()
      // 제출 직후에는 버튼이 잠깐 비활성일 수 있어 렌더가 끝난 뒤 옮깁니다.
      setTimeout(() => {
        if (dialog.open) return
        const target = opener?.isConnected && !opener.disabled ? opener : document.getElementById('content')
        target?.focus()
      })
    }
  }, [])

  return (
    <dialog ref={ref} className="dialog" aria-labelledby={titleId}
      onClose={event => {
        if (!event.currentTarget.open && !isSubmitting) onClose()
      }}
      onCancel={event => {
        event.preventDefault()
        if (!isSubmitting) onClose()
      }}>
      <h2 id={titleId}>{title}</h2>
      <div className="dialog-body">{children}</div>
      <div className="dialog-actions">
        <button type="button" className="button" disabled={isSubmitting} onClick={onClose}>{cancelLabel}</button>
        <button type="button" className={`button button-${tone}`} disabled={isSubmitting} onClick={onConfirm}>
          {isSubmitting ? '처리 중…' : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
