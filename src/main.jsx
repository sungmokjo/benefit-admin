import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { isCallbackPath } from './auth/oauthFlow.js'
import { restoreSession } from './auth/session.js'
import { setTransport } from './api/client.js'
import { setApiBaseUrl } from './api/http.js'
import { configureOAuth } from './auth/oauth.js'
import './styles/tokens.css'
import './styles/base.css'

async function start() {
  let mockNotice = null
  // 이 조건은 배포 빌드에서 항상 false라 mock 폴더가 번들에 들어가지 않습니다.
  if (import.meta.env.DEV && import.meta.env.VITE_ADMIN_MOCK === 'true') {
    const { createMockFetch, mockOAuth, MockBanner } = await import('./mock/index.js')
    setTransport(createMockFetch())
    configureOAuth(mockOAuth)
    mockNotice = <MockBanner />
  } else {
    setApiBaseUrl(import.meta.env.VITE_BASE_URL)
  }
  // 콜백 화면에서는 이전 쿠키의 재발급이 새 로그인 쿠키를 덮을 수 있어 건너뜁니다.
  if (!isCallbackPath(window.location.pathname)) restoreSession()
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <BrowserRouter>
        {mockNotice}
        <App />
      </BrowserRouter>
    </StrictMode>,
  )
}

start()
