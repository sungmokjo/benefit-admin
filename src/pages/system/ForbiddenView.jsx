import { Link } from 'react-router-dom'
import StateView from '../../components/StateView.jsx'
import useDocumentTitle from '../../hooks/useDocumentTitle.js'

export default function ForbiddenView({ home }) {
  useDocumentTitle('권한 없음')
  return (
    <StateView icon="lock" title="이 화면을 볼 권한이 없어요" description="필요하면 관리 권한이 있는 운영자에게 요청해 주세요.">
      {home && <Link className="button button-primary" to={home}>첫 화면으로 가기</Link>}
    </StateView>
  )
}
