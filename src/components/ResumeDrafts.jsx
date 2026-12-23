import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { findArrival } from '../lib/draftStore.js'
import AlertBox from './AlertBox.jsx'

// 로그인하고 처음 도착한 화면이 초안의 화면이 아니면 이어 쓰기 링크를 보여 줍니다.
export default function ResumeDrafts({ owner }) {
  const { pathname } = useLocation()
  const [arrival, setArrival] = useState(() => findArrival(owner, pathname))
  if (!arrival) {
    const next = findArrival(owner, pathname)
    if (next) setArrival(next)
    return null
  }
  if (pathname !== arrival.pathname || arrival.pages.length === 0) return null
  return (
    <AlertBox tone="info" title="아직 보내지 않은 글이 있어요">
      <ul>{arrival.pages.map(page => <li key={page.path}><Link to={page.path}>{page.label} 이어 쓰기</Link></li>)}</ul>
    </AlertBox>
  )
}
