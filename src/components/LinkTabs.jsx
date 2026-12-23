import { Link } from 'react-router-dom'

// 주소가 바뀌는 필터라 탭 역할 대신 링크와 aria-current를 씁니다.
export default function LinkTabs({ label, tabs, current }) {
  return (
    <nav className="tabs" aria-label={label}>
      {tabs.map(tab => (
        <Link key={tab.value} to={tab.to} aria-current={tab.value === current ? 'page' : undefined}>
          {tab.label}
          {tab.value === current && typeof tab.count === 'number' && <span className="count">{tab.count}</span>}
        </Link>
      ))}
    </nav>
  )
}
