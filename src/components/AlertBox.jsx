import Icon from './Icon.jsx'

export default function AlertBox({ tone = 'warn', title, children }) {
  return (
    <div className={`alert-box tone-${tone}`} role={tone === 'danger' || tone === 'warn' ? 'alert' : 'status'}>
      <Icon name={tone === 'info' || tone === 'ok' ? 'info' : 'alert'} />
      <div>
        {title && <strong>{title}</strong>}
        {children && <div className="alert-body">{children}</div>}
      </div>
    </div>
  )
}
