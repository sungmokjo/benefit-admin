import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { restoreSession } from './auth/session.js'
import { setTransport } from './api/client.js'
import './styles/tokens.css'
import './styles/base.css'

async function start() {
  let mockNotice = null
  // 이 조건은 배포 빌드에서 항상 false라 mock 폴더가 번들에 들어가지 않습니다.
  if (import.meta.env.DEV && import.meta.env.VITE_ADMIN_MOCK === 'true') {
    const { createMockFetch, MockBanner } = await import('./mock/index.js')
    setTransport(createMockFetch())
    mockNotice = <MockBanner />
  }
  restoreSession()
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
