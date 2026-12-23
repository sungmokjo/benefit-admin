import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { can, roleLabels } from '../auth/roles.js'
import { logout } from '../auth/session.js'
import Badge from '../components/Badge.jsx'
import ErrorAlert from '../components/ErrorAlert.jsx'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import useSubmit from '../hooks/useSubmit.js'
import { safeHttpUrl } from '../lib/url.js'
import { MENU } from './menu.js'

const serviceUrl = safeHttpUrl(import.meta.env.VITE_SERVICE_URL)

export default function AdminLayout({ user }) {
  const { pathname } = useLocation()
  const mainRef = useRef(null)
  const [previousPath, setPreviousPath] = useState(pathname)
  const { submit, isSubmitting, error, reset } = useSubmit()

  // 화면을 옮기면 이전 오류를 지우고 본문으로 포커스를 옮깁니다.
  if (previousPath !== pathname) {
    setPreviousPath(pathname)
    reset()
  }
  useEffect(() => {
    mainRef.current?.focus()
  }, [pathname])

  return (
    <div className="shell">
      <a className="skip-link" href="#content">본문으로 건너뛰기</a>
      <aside className="sidebar">
        <Logo />
        <nav aria-label="운영자 메뉴">
          {MENU.map(group => {
            const items = group.items.filter(item => can(user.roles, item.permission))
            if (items.length === 0) return null
            return (
              <section key={group.label}>
                <h2>{group.label}</h2>
                <ul>
                  {items.map(item => (
                    <li key={item.to}>
                      <NavLink to={item.to}><Icon name={item.icon} size={16} />{item.label}</NavLink>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </nav>
      </aside>
      <div>
        <header className="topbar">
          {serviceUrl && (
            <a href={serviceUrl} target="_blank" rel="noreferrer">서비스 화면 보기 <Icon name="external" size={14} /></a>
          )}
          <span className="spacer" />
          {roleLabels(user.roles).map(label => <Badge key={label} tone="blue">{label}</Badge>)}
          <strong>{user.name || '운영자'}</strong>
          <button type="button" className="button" disabled={isSubmitting} onClick={() => submit(logout)}>로그아웃</button>
        </header>
        <main className="content" id="content" ref={mainRef} tabIndex={-1}>
          <ErrorAlert error={error} title="로그아웃하지 못했어요. 로그인이 유지되고 있어요" />
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}
