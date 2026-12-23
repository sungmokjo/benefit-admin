import { useCallback, useEffect, useState } from 'react'

// key가 바뀌거나 reload를 부를 때 fetcher를 다시 부릅니다. 늦게 온 이전 응답은 버립니다.
// group이 같으면(같은 목록의 다른 페이지) 새 응답이 올 때까지 이전 데이터를 남겨 포커스를 잃지 않게 합니다.
export default function useQuery(key, fetcher, group = key) {
  const [tick, setTick] = useState(0)
  const [result, setResult] = useState({ requestKey: null })
  const requestKey = `${key}#${tick}`

  useEffect(() => {
    let ignore = false
    fetcher().then(
      response => { if (!ignore) setResult({ requestKey, group, response }) },
      error => { if (!ignore) setResult({ requestKey, group, error }) },
    )
    return () => { ignore = true }
    // fetcher는 렌더마다 새로 만들어져서, 다시 부를지는 requestKey로만 정합니다.
  }, [requestKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const reload = useCallback(() => setTick(value => value + 1), [])
  const isCurrent = result.requestKey === requestKey
  // 같은 대상을 다시 불러오는 동안에는 이전 데이터를 남겨 화면이 깜빡이거나 입력이 지워지지 않게 합니다.
  const current = result.group === group ? result : {}
  return {
    data: current.response?.data,
    meta: current.response?.meta,
    response: current.response,
    error: isCurrent ? result.error : undefined,
    isLoading: !isCurrent,
    reload,
  }
}
