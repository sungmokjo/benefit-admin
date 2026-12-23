import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { legalApi } from '../../api/adminApi.js'
import AlertBox from '../../components/AlertBox.jsx'
import Badge from '../../components/Badge.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import QueryState from '../../components/QueryState.jsx'
import StateView from '../../components/StateView.jsx'
import { LEGAL_TYPES } from '../../config/serverEnums.js'
import useQuery from '../../hooks/useQuery.js'
import NotFoundPage from '../system/NotFoundPage.jsx'

function DocumentBody({ type, version }) {
  const query = useQuery(`legal:${type}:${version}`, () => legalApi.get(type, version))
  return (
    <QueryState query={query} label="문서" notFound="문서를 찾을 수 없어요">
      {query.data && (
        <section className="panel">
          <h2>{query.data.title}</h2>
          <p className="muted">버전 {query.data.version} · 시행일 {query.data.effectiveFrom}</p>
          <p className="plain-text">{query.data.content}</p>
        </section>
      )}
    </QueryState>
  )
}

function VersionBadge({ item }) {
  if (item.current) return <Badge tone="ok">시행 중</Badge>
  if (item.upcoming) return <Badge tone="blue">시행 예정</Badge>
  return <Badge>지난 버전</Badge>
}

function Versions({ type }) {
  const [searchParams] = useSearchParams()
  const query = useQuery(`legal-versions:${type}`, () => legalApi.versions(type))
  const versions = query.data ?? []
  const selected = searchParams.get('version') ?? (versions.find(item => item.current) ?? versions[0])?.version

  return (
    <QueryState query={query} label="버전 목록">
      {versions.length === 0 ? <StateView title="등록된 버전이 없어요" /> : (
        <div className="stack">
          <div className="table-wrap">
            <table>
              <thead><tr><th scope="col">버전</th><th scope="col">제목</th><th scope="col">시행일</th><th scope="col">상태</th></tr></thead>
              <tbody>
                {versions.map(item => (
                  <tr key={item.version}>
                    <td><Link to={`?version=${encodeURIComponent(item.version)}`} aria-current={item.version === selected ? 'true' : undefined}>{item.version}</Link></td>
                    <td>{item.title}</td>
                    <td>{item.effectiveFrom}</td>
                    <td><VersionBadge item={item} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <DocumentBody key={selected} type={type} version={selected} />
        </div>
      )}
    </QueryState>
  )
}

export default function LegalDetailPage() {
  const { type } = useParams()
  const location = useLocation()
  const legalType = LEGAL_TYPES.find(item => item.value === type)
  if (!legalType) return <NotFoundPage />

  return (
    <>
      <PageHeader title={legalType.label} crumbs={[{ label: '약관 문서', to: '/legal-documents' }, { label: legalType.label }]}
        action={<Link className="button button-primary" to={`/legal-documents/new?type=${type}`}>새 버전 등록하기</Link>} />
      {location.state?.isCreated && <AlertBox tone="ok" title="새 버전을 등록했어요" />}
      <Versions type={type} />
    </>
  )
}
