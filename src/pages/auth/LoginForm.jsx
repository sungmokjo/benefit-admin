import { useState } from 'react'
import { login } from '../../auth/session.js'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import Field from '../../components/Field.jsx'
import Icon from '../../components/Icon.jsx'
import useSubmit from '../../hooks/useSubmit.js'

export default function LoginForm({ redirect = null, notice, onSuccess }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isPasswordShown, setPasswordShown] = useState(false)
  const { submit, isSubmitting, error } = useSubmit()

  async function handleSubmit(event) {
    event.preventDefault()
    const result = await submit(() => login(email.trim(), password, redirect))
    if (result.ok) onSuccess(result.value)
  }

  return (
    <>
      {!error && notice}
      <ErrorAlert error={error} title="로그인하지 못했어요" visibleFields={['email', 'password']} />
      <form className="stack" onSubmit={handleSubmit}>
        <Field label="이메일" name="email" errors={error?.fieldErrors}>
          {props => <input {...props} type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />}
        </Field>
        <Field label="비밀번호" name="password" errors={error?.fieldErrors}>
          {props => (
            <div className="input-with-button">
              <input {...props} type={isPasswordShown ? 'text' : 'password'} autoComplete="current-password" required
                value={password} onChange={event => setPassword(event.target.value)} />
              <button type="button" className="button" aria-label="비밀번호 보기" aria-pressed={isPasswordShown}
                onClick={() => setPasswordShown(shown => !shown)}>
                <Icon name={isPasswordShown ? 'eyeOff' : 'eye'} />
              </button>
            </div>
          )}
        </Field>
        <button type="submit" className="button button-primary button-block" disabled={isSubmitting}>
          {isSubmitting ? '확인하는 중…' : '비밀번호 확인하기'}
        </button>
      </form>
    </>
  )
}
