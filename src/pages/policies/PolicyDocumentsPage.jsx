import { useParams } from 'react-router-dom'
import { policyApi } from '../../api/adminApi.js'
import QueryState from '../../components/QueryState.jsx'
import { DOCUMENT_REQUIREMENTS, labelOf } from '../../config/serverEnums.js'
import useQuery from '../../hooks/useQuery.js'
import DocumentsForm from './DocumentsForm.jsx'
import PolicyFrame from './PolicyFrame.jsx'

function SavedDocuments({ documents }) {
  return (
    <section className="panel">
      <h2>지금 저장된 서류</h2>
      {documents.length ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">서류</th><th scope="col">구분</th><th scope="col">조건 안내</th><th scope="col">자동 판정 규칙</th><th scope="col">원문 문구</th></tr></thead>
            <tbody>
              {documents.map(item => (
                <tr key={item.documentId}>
                  <td>{item.name}</td>
                  <td>{labelOf(DOCUMENT_REQUIREMENTS, item.requirement)}</td>
                  <td>{item.conditionText ?? '-'}</td>
                  <td className="mono">{item.conditionRule ? `${item.conditionRule.field} ${item.conditionRule.operator} ${JSON.stringify(item.conditionRule.value)}` : '-'}</td>
                  <td>{item.sourceText}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="muted">등록된 서류가 없어요.</p>}
    </section>
  )
}

function Documents({ policyId }) {
  const query = useQuery(`admin-documents:${policyId}`, () => policyApi.documents(policyId))
  const masters = useQuery('document-masters', () => policyApi.documentMasters())
  return (
    <QueryState query={query} label="서류 목록">
      {query.data && (
        <div className="stack">
          <SavedDocuments documents={query.data.documents} />
          <QueryState query={masters} label="서류 종류">
            {masters.data && (
              <DocumentsForm policyId={policyId} saved={query.data.documents} masters={masters.data.documents}
                isReloading={query.isLoading} onSaved={query.reload} />
            )}
          </QueryState>
        </div>
      )}
    </QueryState>
  )
}

export default function PolicyDocumentsPage() {
  const { policyId } = useParams()
  return (
    <PolicyFrame policyId={policyId} current="documents">
      <Documents key={policyId} policyId={policyId} />
    </PolicyFrame>
  )
}
