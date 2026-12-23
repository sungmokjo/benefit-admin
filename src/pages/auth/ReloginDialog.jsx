import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { leaveExpired } from '../../auth/session.js'
import useSession from '../../auth/useSession.js'
import { listDrafts } from '../../lib/draftStore.js'
import { safeInternalPath } from '../../lib/url.js'
import SocialButtons from './SocialButtons.jsx'

// 만료되면 화면을 가리고 다시 로그인하게 합니다. 로그인 창으로 옮겨도 작성 중인 글은 초안으로 남습니다.
export default function ReloginDialog() {
  const ref = useRef(null)
  const { pathname, search } = useLocation()
  const { user } = useSession()
  // 전송 중 만료된 요청은 서버가 거절한 것이라 'sending'도 보내지 않은 글로 봅니다.
  const hasUnsentDraft = listDrafts(user?.subject).some(draft => draft.send !== 'unknown')

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} className="dialog dialog-lock" aria-labelledby="relogin-title"
      onCancel={event => event.preventDefault()}
      onClose={event => {
        // Esc를 두 번 누르면 브라우저가 강제로 닫을 수 있어 다시 엽니다.
        if (!event.currentTarget.open && event.currentTarget.isConnected) event.currentTarget.showModal()
      }}>
      <div className="stack">
        <h2 id="relogin-title">로그인이 만료됐어요</h2>
        {hasUnsentDraft && <p>작성 중이던 글은 아직 보내지 않았어요.</p>}
        <p className="muted">같은 계정으로 다시 로그인하면 작성 중이던 글을 이어서 쓸 수 있어요.</p>
        <SocialButtons from={safeInternalPath(`${pathname}${search}`)} />
        <button type="button" className="button button-block" onClick={leaveExpired}>로그인 화면으로 나가기</button>
      </div>
    </dialog>
  )
}
