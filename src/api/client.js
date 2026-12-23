import { createApiClient } from './authClient.js'

let transport = (...args) => fetch(...args)
const listeners = { token: () => {}, expired: () => {}, roleDenied: () => {} }

export const client = createApiClient({
  fetchImpl: (...args) => transport(...args),
  locks: typeof navigator !== 'undefined' ? navigator.locks : undefined,
  onToken: token => listeners.token(token),
  onSessionExpired: () => listeners.expired(),
  onRoleDenied: () => listeners.roleDenied(),
})

// 예시 모드에서만 바꿉니다.
export function setTransport(fetchImpl) {
  transport = fetchImpl
}

export function setClientListeners(next) {
  Object.assign(listeners, next)
}
