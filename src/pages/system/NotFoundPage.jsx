import { Link } from 'react-router-dom'
import StateView from '../../components/StateView.jsx'
import useDocumentTitle from '../../hooks/useDocumentTitle.js'

export default function NotFoundPage() {
  useDocumentTitle('없는 화면')
  return (
    <StateView title="화면을 찾을 수 없어요" description="주소를 다시 확인해 주세요.">
      <Link className="button button-primary" to="/">첫 화면으로 가기</Link>
    </StateView>
  )
}
