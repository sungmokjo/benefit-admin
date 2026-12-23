import Icon from './Icon.jsx'

export default function StateView({ icon = 'info', title, description, children }) {
  return (
    <div className="state-view">
      <Icon name={icon} size={32} />
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {children}
    </div>
  )
}
