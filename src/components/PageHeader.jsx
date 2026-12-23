import { Link } from 'react-router-dom'
import useDocumentTitle from '../hooks/useDocumentTitle.js'

export default function PageHeader({ title, description, crumbs = [], action }) {
  useDocumentTitle(title)
  return (
    <header className="page-header">
      {crumbs.length > 0 && (
        <nav aria-label="현재 위치">
          <ol className="crumbs">
            {crumbs.map(crumb => <li key={crumb.label}>{crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : crumb.label}</li>)}
          </ol>
        </nav>
      )}
      <div className="page-title">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
    </header>
  )
}
