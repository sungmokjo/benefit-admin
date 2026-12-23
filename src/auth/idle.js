// 30분 동안 조작이 없으면 로그아웃합니다. 마지막 조작 시각은 탭끼리 함께 보도록 localStorage에 둡니다.
export const IDLE_LIMIT_MS = 30 * 60 * 1000
const KEY = 'hb-admin-last-activity'
const CHECK_EVERY_MS = 30 * 1000
const WRITE_EVERY_MS = 10 * 1000
const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']

const defaultStorage = () => (typeof window === 'undefined' ? null : window.localStorage)

function lastActivity(storage) {
  try {
    return Number(storage?.getItem(KEY)) || 0
  } catch {
    return 0
  }
}

export function markActive(now = Date.now(), storage = defaultStorage()) {
  try {
    storage?.setItem(KEY, String(now))
  } catch {
    // 저장 공간을 못 쓰면 유휴 시간을 잴 수 없습니다.
  }
}

export function clearActivity(storage = defaultStorage()) {
  try {
    storage?.removeItem(KEY)
  } catch {
    // 저장 공간을 못 쓰면 지울 기록도 없습니다.
  }
}

// 기록이 없으면(처음 여는 브라우저) 유휴로 보지 않습니다.
export function isIdle(now = Date.now(), storage = defaultStorage()) {
  const last = lastActivity(storage)
  return last > 0 && now - last >= IDLE_LIMIT_MS
}

// 감시를 시작하고, 그만두는 함수를 돌려줍니다.
// 조작이 들어와도 먼저 검사해, 절전에서 깨어난 뒤의 첫 클릭이 시간을 되살리지 않게 합니다.
export function watchIdle(onIdle) {
  let written = 0
  const check = () => {
    if (!isIdle()) return false
    stop()
    onIdle()
    return true
  }
  const onActivity = () => {
    const now = Date.now()
    if (check() || now - written < WRITE_EVERY_MS) return
    written = now
    markActive(now)
  }
  const options = { capture: true, passive: true }
  ACTIVITY_EVENTS.forEach(type => window.addEventListener(type, onActivity, options))
  window.addEventListener('focus', check)
  document.addEventListener('visibilitychange', check)
  const timer = setInterval(check, CHECK_EVERY_MS)

  function stop() {
    ACTIVITY_EVENTS.forEach(type => window.removeEventListener(type, onActivity, options))
    window.removeEventListener('focus', check)
    document.removeEventListener('visibilitychange', check)
    clearInterval(timer)
  }

  if (!check() && !lastActivity(defaultStorage())) markActive()
  return stop
}
