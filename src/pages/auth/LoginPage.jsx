import { useSearchParams } from 'react-router-dom'
import AlertBox from '../../components/AlertBox.jsx'
import { listDrafts } from '../../lib/draftStore.js'
import { safeInternalPath } from '../../lib/url.js'
import AuthCard from './AuthCard.jsx'
import SocialButtons from './SocialButtons.jsx'

const NOTICES = {
  expired: { title: '로그인이 만료됐어요', body: '다시 로그인해 주세요.' },
  idle: { title: '30분 동안 조작이 없어 로그아웃했어요', body: '다시 로그인해 주세요.' },
  idleFailed: {
    title: '30분 동안 조작이 없어 화면을 닫았어요',
    body: '서버 로그아웃은 하지 못했어요. 공용 컴퓨터라면 브라우저의 사이트 데이터를 지워 주세요.',
  },
  notAdmin: {
    title: '운영자 권한이 없는 계정이에요',
    body: '이 계정에는 운영자 권한이 없어요. 권한이 필요하면 개발 담당자에게 요청해 주세요.',
  },
  logoutFailed: {
    title: '로그아웃하지 못했어요',
    body: '운영자 권한이 없는 계정의 로그인이 남아 있을 수 있어요. 공용 컴퓨터라면 브라우저의 사이트 데이터를 지워 주세요.',
  },
}

export default function LoginPage({ reason }) {
  const [searchParams] = useSearchParams()
  const notice = NOTICES[reason]
  const hasUnsentDraft = listDrafts(null).some(draft => draft.send !== 'unknown')

  return (
    <AuthCard title="운영자 로그인" description="운영자로 지정된 계정만 들어올 수 있어요.">
      {notice && <AlertBox title={notice.title}>{notice.body}</AlertBox>}
      {hasUnsentDraft && <p className="muted">작성 중이던 글은 아직 보내지 않았어요. 같은 계정으로 로그인하면 이어서 쓸 수 있어요.</p>}
      <SocialButtons from={safeInternalPath(searchParams.get('redirect'))} />
      <p className="muted">카카오와 네이버는 서로 다른 계정이에요. 운영자로 지정된 쪽으로 로그인해 주세요.</p>
    </AuthCard>
  )
}
