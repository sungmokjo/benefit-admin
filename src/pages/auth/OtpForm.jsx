import { useEffect, useState } from 'react'
import { session, verifyOtp } from '../../auth/session.js'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import Field from '../../components/Field.jsx'
import useSubmit from '../../hooks/useSubmit.js'

function secondsLeft(expiresAt) {
  return Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
}

export default function OtpForm({ onSuccess, onRestart }) {
  const [{ expiresAt }] = useState(() => session.getPending())
  const [remaining, setRemaining] = useState(() => secondsLeft(expiresAt))
  const [code, setCode] = useState('')
  const { submit, isSubmitting, error } = useSubmit()

  useEffect(() => {
    const timer = setInterval(() => setRemaining(secondsLeft(expiresAt)), 1000)
    return () => clearInterval(timer)
  }, [expiresAt])

  async function handleSubmit(event) {
    event.preventDefault()
    const result = await submit(() => verifyOtp(code))
    if (result.ok && result.value) onSuccess(result.value)
  }

  const isExpired = remaining === 0
  return (
    <form className="stack" onSubmit={handleSubmit}>
      <ErrorAlert error={error} title="인증번호를 확인하지 못했어요" visibleFields={['code']} />
      <Field label="인증번호" name="code" errors={error?.fieldErrors}
        hint={isExpired ? '시간이 지났어요. 비밀번호부터 다시 해 주세요.' : `남은 시간 ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`}>
        {props => (
          <input {...props} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required
            placeholder="숫자 6자리" value={code} onChange={event => setCode(event.target.value.replace(/\D/g, ''))} />
        )}
      </Field>
      <button type="submit" className="button button-primary button-block" disabled={isSubmitting || isExpired}>로그인하기</button>
      <button type="button" className="button button-block" disabled={isSubmitting} onClick={onRestart}>비밀번호부터 다시 하기</button>
    </form>
  )
}
