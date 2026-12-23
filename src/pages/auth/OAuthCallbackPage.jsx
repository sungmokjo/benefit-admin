import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { saveLastProvider } from '../../auth/lastProvider.js'
import { createOnce, finishLogin, PROVIDERS } from '../../auth/oauthFlow.js'
import { completeSocialLogin } from '../../auth/session.js'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import { safeInternalPath } from '../../lib/url.js'
import AuthCard from './AuthCard.jsx'

// 카카오·네이버 로그인 창에서 돌아오는 화면입니다.
const finishOnce = createOnce(params => finishLogin(params, { storage: window.sessionStorage, login: completeSocialLogin }))

function describe(failure) {
  const provider = PROVIDERS[failure.provider]?.label ?? ''
  const notAdmin = `이 ${provider} 계정에는 운영자 권한이 없어요. 권한이 필요하면 개발 담당자에게 요청해 주세요.`
  const messages = {
    invalid: { title: '로그인을 확인하지 못했어요', description: '이미 처리했거나 여기서 시작하지 않은 로그인이에요.' },
    cancelled: { title: '로그인을 취소했어요', description: '로그인 화면에서 다시 시도해 주세요.' },
    notAdmin: { title: '운영자 권한이 없는 계정이에요', description: notAdmin },
    signupRequired: {
      title: '가입되지 않은 계정이에요',
      description: '서비스 화면에서 먼저 가입한 뒤 운영자 지정을 요청해 주세요. 카카오와 네이버는 서로 다른 회원이에요.',
    },
    logoutFailed: {
      title: '운영자 권한이 없는 계정이에요',
      description: `${notAdmin} 로그아웃은 하지 못했어요. 공용 컴퓨터라면 브라우저의 사이트 데이터를 지워 주세요.`,
    },
    error: { title: '로그인하지 못했어요', description: '로그인 화면에서 다시 시도해 주세요.' },
  }
  return messages[failure.kind]
}

export default function OAuthCallbackPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [failure, setFailure] = useState(null)

  useEffect(() => {
    let ignore = false
    const pendingResult = finishOnce(params)
    // 인가 코드와 state를 주소창·방문 기록에 남기지 않습니다. 라우터의 params는 그대로라 요청은 한 번입니다.
    window.history.replaceState(window.history.state, '', window.location.pathname)
    pendingResult.then(
      result => {
        if (ignore) return
        const from = safeInternalPath(result.from)
        if (result.outcome === 'admin') {
          saveLastProvider(result.provider)
          navigate(from ?? '/', { replace: true })
          return
        }
        const kind = result.outcome === 'notAdmin' && !result.isLoggedOut ? 'logoutFailed' : result.outcome
        setFailure({ kind, provider: result.provider, from })
      },
      error => { if (!ignore) setFailure({ kind: 'error', error, from: safeInternalPath(error.from) }) },
    )
    return () => { ignore = true }
  }, [params, navigate])

  const message = failure ? describe(failure) : { title: '로그인하고 있어요', description: '잠시만 기다려 주세요.' }
  const loginHref = failure?.from ? `/login?redirect=${encodeURIComponent(failure.from)}` : '/login'

  return (
    <div aria-live="polite">
      <AuthCard title={message.title} description={message.description}>
        <ErrorAlert error={failure?.error} title="서버가 알려 준 내용" />
        {/* 화면을 새로 열어 남아 있는 로그인을 다시 확인합니다. */}
        {failure && <a className="button button-primary button-block" href={loginHref}>로그인 화면으로</a>}
      </AuthCard>
    </div>
  )
}
