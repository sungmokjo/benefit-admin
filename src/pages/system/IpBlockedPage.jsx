import { restoreSession } from '../../auth/session.js'
import Logo from '../../components/Logo.jsx'
import useDocumentTitle from '../../hooks/useDocumentTitle.js'
import { IP_BLOCKED_CODE } from '../../api/errors.js'

export default function IpBlockedPage() {
  useDocumentTitle('접속할 수 없는 네트워크')
  return (
    <main className="center-page">
      <div className="card">
        <Logo />
        <h1>이 네트워크에서는 들어올 수 없어요</h1>
        <p className="muted">허용된 네트워크에서만 운영자 화면을 열 수 있어요. 네트워크를 바꾼 뒤 다시 시도해 주세요.</p>
        <button type="button" className="button button-primary button-block" onClick={restoreSession}>다시 시도하기</button>
        <p className="muted">오류 코드 {IP_BLOCKED_CODE}</p>
      </div>
    </main>
  )
}
