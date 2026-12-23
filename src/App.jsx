import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { canOpen, loginPath } from './auth/guard.js'
import { homePath } from './auth/roles.js'
import { restoreSession, session } from './auth/session.js'
import useSession from './auth/useSession.js'
import StateView from './components/StateView.jsx'
import AdminLayout from './layout/AdminLayout.jsx'
import { safeInternalPath } from './lib/url.js'
import LoginPage from './pages/auth/LoginPage.jsx'
import OtpPage from './pages/auth/OtpPage.jsx'
import OtpSetupPage from './pages/auth/OtpSetupPage.jsx'
import ReloginDialog from './pages/auth/ReloginDialog.jsx'
import ForbiddenView from './pages/system/ForbiddenView.jsx'
import IpBlockedPage from './pages/system/IpBlockedPage.jsx'
import NotFoundPage from './pages/system/NotFoundPage.jsx'
import { ROUTES } from './routes.js'

// 로그인한 뒤에는 로그인 화면 대신 원래 가려던 화면으로 보냅니다.
function GuestOnly({ user, children }) {
  const [searchParams] = useSearchParams()
  if (!user) return children
  const redirect = session.getRedirect() ?? safeInternalPath(searchParams.get('redirect'))
  return <Navigate to={redirect ?? homePath(user.roles) ?? '/'} replace />
}

export default function App() {
  const { status, user, reason } = useSession()
  const location = useLocation()

  if (status === 'ipBlocked') return <IpBlockedPage />
  if (status === 'restoring') return <p className="loading" role="status">로그인을 확인하고 있어요…</p>
  if (status === 'unavailable') {
    return (
      <main className="center-page">
        <StateView icon="cloudOff" title="서버에 연결하지 못했어요" description="잠시 후 다시 시도해 주세요.">
          <button type="button" className="button button-primary" onClick={restoreSession}>다시 시도하기</button>
        </StateView>
      </main>
    )
  }

  const home = user ? homePath(user.roles) : null

  return (
    <>
      {status === 'expired' && <ReloginDialog />}
      <Routes>
        <Route path="/login" element={<GuestOnly user={user}><LoginPage expired={reason === 'expired'} /></GuestOnly>} />
        <Route path="/login/otp" element={<GuestOnly user={user}><OtpPage /></GuestOnly>} />
        <Route path="/login/otp-setup" element={<GuestOnly user={user}><OtpSetupPage /></GuestOnly>} />
        <Route element={user ? <AdminLayout key={user.subject} user={user} /> : <Navigate to={loginPath(location.pathname, location.search, reason)} replace />}>
          <Route index element={home ? <Navigate to={home} replace /> : <ForbiddenView />} />
          {ROUTES.map(({ path, Component }) => (
            <Route key={path} path={path}
              element={canOpen(user, path) ? <Component key={location.pathname} user={user} /> : <ForbiddenView home={home} />} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}
