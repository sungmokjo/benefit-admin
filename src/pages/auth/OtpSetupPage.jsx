import { Navigate } from 'react-router-dom'
import { loadOtpSetup, session } from '../../auth/session.js'
import QueryState from '../../components/QueryState.jsx'
import useQuery from '../../hooks/useQuery.js'
import AuthCard from './AuthCard.jsx'
import OtpForm from './OtpForm.jsx'
import useOtpNavigation from './useOtpNavigation.js'

function SetupSteps() {
  const navigation = useOtpNavigation()
  const query = useQuery('otp-setup', () => loadOtpSetup().then(data => ({ data })))
  return (
    <>
      <QueryState query={query} label="OTP 등록 정보">
        <div className="stack">
          <div>
            <h2>1. 인증 앱에 등록하기</h2>
            <p className="muted">인증 앱에서 &lsquo;설정 키 직접 입력&rsquo;을 고르고 아래 키를 넣어 주세요. 다른 사람에게 보여 주지 마세요.</p>
          </div>
          <p className="quote mono">{query.data?.secret}</p>
          <details>
            <summary>등록 주소(otpauth) 보기</summary>
            <p className="mono muted">{query.data?.uri}</p>
          </details>
          <h2>2. 앱에 보이는 숫자 입력하기</h2>
          <OtpForm {...navigation} />
        </div>
      </QueryState>
      {/* 등록 요청이 실패해도 처음으로 돌아갈 수 있게 합니다. 성공하면 OtpForm 안에 같은 버튼이 있습니다. */}
      {!query.response && (
        <button type="button" className="button button-block" onClick={navigation.onRestart}>비밀번호부터 다시 하기</button>
      )}
    </>
  )
}

export default function OtpSetupPage() {
  if (!session.getPending()) return <Navigate to="/login" replace />
  return (
    <AuthCard title="OTP 앱 등록" description="첫 로그인이거나 OTP가 초기화됐어요.">
      <SetupSteps />
    </AuthCard>
  )
}
