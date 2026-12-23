import { PROVIDERS } from './oauthFlow.js'

// 다시 로그인할 때 방금 쓴 로그인 수단을 알려 주려고 이 탭에만 둡니다.
const KEY = 'hb-admin-last-provider'

export function saveLastProvider(provider) {
  try {
    window.sessionStorage.setItem(KEY, provider)
  } catch {
    // 안내만 빠집니다.
  }
}

export function lastProviderLabel() {
  try {
    const provider = window.sessionStorage.getItem(KEY)
    return Object.hasOwn(PROVIDERS, provider) ? PROVIDERS[provider].label : null
  } catch {
    return null
  }
}
