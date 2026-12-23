import { Navigate } from 'react-router-dom'
import { session } from '../../auth/session.js'
import AuthCard from './AuthCard.jsx'
import OtpForm from './OtpForm.jsx'
import useOtpNavigation from './useOtpNavigation.js'

export default function OtpPage() {
  const navigation = useOtpNavigation()
  if (!session.getPending()) return <Navigate to="/login" replace />
  return (
    <AuthCard title="인증번호 입력" description="인증 앱에 보이는 숫자를 넣어 주세요.">
      <OtpForm {...navigation} />
    </AuthCard>
  )
}
