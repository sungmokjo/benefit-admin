import { useParams } from 'react-router-dom'
import { policyApi } from '../../api/adminApi.js'
import QueryState from '../../components/QueryState.jsx'
import { DOCUMENT_REQUIREMENTS, labelOf } from '../../config/serverEnums.js'
import useQuery from '../../hooks/useQuery.js'
import DocumentsForm from './DocumentsForm.jsx'
import PolicyFrame from './PolicyFrame.jsx'

function CurrentDocuments({ policyId }) {
  const query = useQuery(`documents:${policyId}`, () => policyApi.documents(policyId))
  return (
    <section className="panel">
      <h2>지금 사용자에게 보이는 서류</h2>
      <QueryState query={query} label="서류 목록">
        {query.data?.items?.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th scope="col">서류</th><th scope="col">구분</th><th scope="col">조건 안내</th><th scope="col">원문 문구</th></tr></thead>
              <tbody>
                {query.data.items.map(item => (
                  <tr key={item.documentId}>
                    <td>{item.name}</td>
                    <td>{labelOf(DOCUMENT_REQUIREMENTS, item.requirement)}</td>
                    <td>{item.conditionText ?? '-'}</td>
                    <td>{item.sourceText}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="muted">등록된 서류가 없어요.</p>}
        <p className="muted">자동 판정 규칙은 이 조회 결과에 들어 있지 않아요.</p>
      </QueryState>
    </section>
  )
}

function NewDocuments({ policyId }) {
  const masters = useQuery('document-masters', () => policyApi.documentMasters())
  return (
    <QueryState query={masters} label="서류 종류">
      {masters.data && <DocumentsForm policyId={policyId} masters={masters.data.documents} />}
    </QueryState>
  )
}

export default function PolicyDocumentsPage() {
  const { policyId } = useParams()
  return (
    <PolicyFrame policyId={policyId} current="documents">
      <div className="stack">
        <CurrentDocuments policyId={policyId} />
        <NewDocuments policyId={policyId} />
      </div>
    </PolicyFrame>
  )
}
