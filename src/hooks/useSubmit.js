import { useCallback, useRef, useState } from 'react'

// 쓰기 요청을 한 번에 하나만 보냅니다. ref로 잠가 연속 클릭도 막습니다.
export default function useSubmit() {
  const lock = useRef(false)
  const [isSubmitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const submit = useCallback(async task => {
    if (lock.current) return { ok: false }
    lock.current = true
    setSubmitting(true)
    setError(null)
    try {
      return { ok: true, value: await task() }
    } catch (failure) {
      setError(failure)
      return { ok: false, error: failure }
    } finally {
      lock.current = false
      setSubmitting(false)
    }
  }, [])

  const reset = useCallback(() => setError(null), [])
  return { submit, isSubmitting, error, reset }
}
