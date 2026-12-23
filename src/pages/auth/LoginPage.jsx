import { useNavigate, useSearchParams } from 'react-router-dom'
import AlertBox from '../../components/AlertBox.jsx'
import { safeInternalPath } from '../../lib/url.js'
import AuthCard from './AuthCard.jsx'
import LoginForm from './LoginForm.jsx'

export default function LoginPage({ expired }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  return (
    <AuthCard title="운영자 로그인" description="초대받은 운영자만 들어올 수 있어요.">
      <LoginForm redirect={safeInternalPath(searchParams.get('redirect'))}
        notice={expired && <AlertBox title="로그인이 만료됐어요">다시 로그인해 주세요.</AlertBox>}
        onSuccess={result => navigate(result.needsSetup ? '/login/otp-setup' : '/login/otp')} />
      <p className="muted">계정이 잠겼거나 초대 메일을 못 받았다면 관리 권한이 있는 운영자에게 알려 주세요.</p>
    </AuthCard>
  )
}
