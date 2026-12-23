import { useId } from 'react'

// 라벨·도움말·서버 fieldErrors를 입력칸에 연결합니다. children은 입력칸에 펼칠 속성을 받는 함수입니다.
export default function Field({ label, hint, name, errors = [], children }) {
  const id = useId()
  const messages = errors.filter(item => item.field === name).map(item => item.message)
  const describedBy = [hint && `${id}-hint`, messages.length > 0 && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, name, 'aria-invalid': messages.length > 0 || undefined, 'aria-describedby': describedBy || undefined })}
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {messages.length > 0 && <p className="field-error" id={`${id}-error`}>{messages.join(' ')}</p>}
    </div>
  )
}
