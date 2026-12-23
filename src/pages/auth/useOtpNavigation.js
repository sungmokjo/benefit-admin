import { useNavigate } from 'react-router-dom'
import { homePath } from '../../auth/roles.js'
import { clearPending } from '../../auth/session.js'

export default function useOtpNavigation() {
  const navigate = useNavigate()
  return {
    onSuccess: result => navigate(result.redirect ?? homePath(result.roles) ?? '/', { replace: true }),
    onRestart: () => {
      clearPending()
      navigate('/login', { replace: true })
    },
  }
}
