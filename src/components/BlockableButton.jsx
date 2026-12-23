import { useId } from 'react'
import AlertBox from './AlertBox.jsx'

// reason이 있으면 버튼을 비활성하고 이유를 함께 보여 줍니다.
export default function BlockableButton({ reason, children, type = 'button', ...props }) {
  const id = useId()
  return (
    <div className="blockable">
      {reason && (
        <div id={id}>
          <AlertBox tone="info" title="지금은 사용할 수 없어요">{reason}</AlertBox>
        </div>
      )}
      <button {...props} type={type} className="button button-primary" disabled={!!reason || props.disabled}
        aria-describedby={reason ? id : undefined}>
        {children}
      </button>
    </div>
  )
}
