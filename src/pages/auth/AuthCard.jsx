import Logo from '../../components/Logo.jsx'
import useDocumentTitle from '../../hooks/useDocumentTitle.js'

export default function AuthCard({ title, description, children }) {
  useDocumentTitle(title)
  return (
    <main className="center-page">
      <div className="card">
        <Logo />
        <div>
          <h1>{title}</h1>
          <p className="muted">{description}</p>
        </div>
        {children}
      </div>
    </main>
  )
}
