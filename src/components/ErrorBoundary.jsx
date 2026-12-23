import { Component } from 'react'
import StateView from './StateView.jsx'

// 화면을 그리다 난 오류가 앱 전체를 빈 화면으로 만들지 않게 막습니다.
export default class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <StateView icon="alert" title="화면을 표시하지 못했어요" description="새로고침한 뒤 다시 시도해 주세요.">
        <button type="button" className="button button-primary" onClick={() => window.location.reload()}>새로고침</button>
      </StateView>
    )
  }
}
