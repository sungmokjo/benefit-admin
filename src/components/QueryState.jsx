import { errorMessage } from '../api/errors.js'
import Icon from './Icon.jsx'
import StateView from './StateView.jsx'

// 조회의 로딩·오류·404 상태를 한곳에서 보여 주고, 데이터가 있으면 children을 그립니다.
export default function QueryState({ query, label, notFound, children }) {
  const { error, response, isLoading, reload } = query
  if (error) {
    const isMissing = error.status === 404
    const title = isMissing
      ? notFound ?? `${label}을(를) 찾을 수 없어요`
      : error.code === 'FORBIDDEN' ? '이 화면을 볼 권한이 없어요' : `${label}을(를) 불러오지 못했어요`
    return (
      <StateView icon={error.code === 'FORBIDDEN' ? 'lock' : 'cloudOff'} title={title} description={errorMessage(error)}>
        <button type="button" className="button" onClick={reload}>
          <Icon name="refresh" size={16} /> 다시 불러오기
        </button>
      </StateView>
    )
  }
  if (!response) return <p className="loading" role="status">불러오는 중이에요…</p>
  return <div aria-busy={isLoading}>{children}</div>
}
