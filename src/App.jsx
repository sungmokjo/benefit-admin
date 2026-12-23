import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { loginPath } from './auth/guard.js'
import { isCallbackPath } from './auth/oauthFlow.js'
import { isAdminRole } from './auth/roles.js'
import { restoreSession } from './auth/session.js'
import useSession from './auth/useSession.js'
import StateView from './components/StateView.jsx'
import AdminLayout from './layout/AdminLayout.jsx'
import { safeInternalPath } from './lib/url.js'
import LoginPage from './pages/auth/LoginPage.jsx'
import OAuthCallbackPage from './pages/auth/OAuthCallbackPage.jsx'
import ReloginDialog from './pages/auth/ReloginDialog.jsx'
import NotFoundPage from './pages/system/NotFoundPage.jsx'
import { ROUTES } from './routes.js'

const HOME_PATH = '/inquiries'

// 로그인한 뒤에는 로그인 화면 대신 원래 가려던 화면으로 보냅니다.
function GuestOnly({ user, children }) {
  const [searchParams] = useSearchParams()
  if (!user) return children
  return <Navigate to={safeInternalPath(searchParams.get('redirect')) ?? HOME_PATH} replace />
}

export default function App() {
  const { status, user, reason } = useSession()
  const location = useLocation()

  // 콜백 화면은 로그인 확인 상태와 상관없이 먼저 처리합니다.
  if (isCallbackPath(location.pathname)) return <OAuthCallbackPage />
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

  // 표시용 가드입니다. 실제 권한 검사는 서버가 합니다.
  const admin = user && isAdminRole(user.role) ? user : null

  return (
    <>
      {status === 'expired' && <ReloginDialog />}
      <Routes>
        <Route path="/login" element={<GuestOnly user={admin}><LoginPage reason={reason} /></GuestOnly>} />
        <Route element={admin ? <AdminLayout key={admin.subject} user={admin} /> : <Navigate to={loginPath(location.pathname, location.search, reason)} replace />}>
          <Route index element={<Navigate to={HOME_PATH} replace />} />
          {ROUTES.map(({ path, Component }) => (
            <Route key={path} path={path} element={<Component key={location.pathname} />} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}
