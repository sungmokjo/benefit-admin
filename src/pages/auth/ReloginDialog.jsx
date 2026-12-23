import { useEffect, useRef, useState } from 'react'
import { clearPending, leaveExpired } from '../../auth/session.js'
import AlertBox from '../../components/AlertBox.jsx'
import LoginForm from './LoginForm.jsx'
import OtpForm from './OtpForm.jsx'

// 만료돼도 작성 중인 화면을 내리지 않고 그 위에서 다시 로그인합니다.
// 자리를 비운 사이 내용이 보이지 않게 배경은 완전히 가립니다. 입력한 글은 메모리에만 있습니다.
export default function ReloginDialog() {
  const ref = useRef(null)
  const [step, setStep] = useState('password')

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  function handleRestart() {
    clearPending()
    setStep('password')
  }

  return (
    <dialog ref={ref} className="dialog dialog-lock" aria-labelledby="relogin-title"
      onCancel={event => event.preventDefault()}
      onClose={event => {
        // Esc를 두 번 누르면 브라우저가 강제로 닫을 수 있어 다시 엽니다.
        if (!event.currentTarget.open && event.currentTarget.isConnected) event.currentTarget.showModal()
      }}>
      <div className="stack">
        <h2 id="relogin-title">로그인이 만료됐어요</h2>
        <p className="muted">같은 계정으로 다시 로그인하면 작성 중이던 내용에서 이어서 할 수 있어요.</p>
        {step === 'password' && <LoginForm onSuccess={result => setStep(result.needsSetup ? 'setup' : 'otp')} />}
        {step === 'otp' && <OtpForm onSuccess={() => {}} onRestart={handleRestart} />}
        {step === 'setup' && (
          <AlertBox title="OTP 앱을 다시 등록해야 해요">로그인 화면으로 나가서 진행해 주세요.</AlertBox>
        )}
        <button type="button" className="button button-block" onClick={leaveExpired}>
          로그인 화면으로 나가기 (작성 중인 내용은 사라져요)
        </button>
      </div>
    </dialog>
  )
}
