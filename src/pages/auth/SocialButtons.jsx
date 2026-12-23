import { useEffect, useState } from 'react'
import { lastProviderLabel } from '../../auth/lastProvider.js'
import { startSocialLogin } from '../../auth/oauth.js'
import { PROVIDERS } from '../../auth/oauthFlow.js'
import AlertBox from '../../components/AlertBox.jsx'

export default function SocialButtons({ from }) {
  const [isLeaving, setLeaving] = useState(false)
  const [failure, setFailure] = useState('')

  // 로그인 창에서 '뒤로'로 돌아오면(bfcache) 버튼 잠금을 풉니다.
  useEffect(() => {
    const unlock = event => {
      if (event.persisted) setLeaving(false)
    }
    window.addEventListener('pageshow', unlock)
    return () => window.removeEventListener('pageshow', unlock)
  }, [])

  const lastLabel = lastProviderLabel()

  function handleStart(provider) {
    setFailure('')
    setLeaving(true)
    try {
      if (startSocialLogin(provider, from)) return
      setFailure(`${PROVIDERS[provider].label} 로그인이 아직 설정되지 않았어요.`)
    } catch {
      setFailure('로그인을 시작하지 못했어요. 브라우저의 저장 공간 설정을 확인해 주세요.')
    }
    setLeaving(false)
  }

  return (
    <div className="stack">
      {lastLabel && <p className="muted">방금 {lastLabel}로 로그인했어요.</p>}
      {failure && <AlertBox>{failure}</AlertBox>}
      {Object.entries(PROVIDERS).map(([provider, { label }]) => (
        <button key={provider} type="button" className={`button button-block button-${provider}`} disabled={isLeaving}
          onClick={() => handleStart(provider)}>
          {label}로 로그인
        </button>
      ))}
    </div>
  )
}
