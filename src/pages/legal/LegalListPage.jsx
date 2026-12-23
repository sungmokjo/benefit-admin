import { Link } from 'react-router-dom'
import PageHeader from '../../components/PageHeader.jsx'
import { LEGAL_TYPES } from '../../config/serverEnums.js'

export default function LegalListPage() {
  return (
    <>
      <PageHeader title="약관 문서" description="개정 문구는 새 버전으로 등록해요."
        action={<Link className="button button-primary" to="/legal-documents/new">새 버전 등록하기</Link>} />
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">문서 종류</th><th scope="col">관리</th></tr></thead>
          <tbody>
            {LEGAL_TYPES.map(item => (
              <tr key={item.value}>
                <td>{item.label}</td>
                <td><Link className="button" to={`/legal-documents/${item.value}`}>버전 보기<span className="sr-only"> ({item.label})</span></Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
