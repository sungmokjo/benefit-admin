import { Link, useSearchParams } from 'react-router-dom'
import { suspensionApi } from '../../api/adminApi.js'
import AlertBox from '../../components/AlertBox.jsx'
import Badge from '../../components/Badge.jsx'
import LinkTabs from '../../components/LinkTabs.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import Pagination from '../../components/Pagination.jsx'
import QueryState from '../../components/QueryState.jsx'
import StateView from '../../components/StateView.jsx'
import useQuery from '../../hooks/useQuery.js'
import { formatDateTime, parsePage } from '../../lib/format.js'
import { NOT_EXECUTED_NOTICE, SUSPENSION_STATUS } from './status.js'

const TABS = [
  ...Object.entries(SUSPENSION_STATUS).map(([value, { label }]) => ({ value, label })),
  { value: 'ALL', label: '전체' },
]

export default function SuspensionListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.find(item => item.value === searchParams.get('status'))?.value ?? 'RECEIVED'
  const page = parsePage(searchParams.get('page'))
  const query = useQuery(`suspensions:${tab}:${page}`, () => suspensionApi.list({ status: tab === 'ALL' ? undefined : tab, page }), `suspensions:${tab}`)

  return (
    <>
      <PageHeader title="개인정보 처리 정지 요청" description="오래된 요청부터 보여요. 처리 기한은 접수 후 10일이에요." />
      <AlertBox tone="info">{NOT_EXECUTED_NOTICE}</AlertBox>
      <LinkTabs label="처리 상태" current={tab}
        tabs={TABS.map(item => ({ ...item, to: `?status=${item.value}`, count: query.meta?.totalElements }))} />
      <QueryState query={query} label="요청 목록">
        {query.data?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th scope="col">요청 번호</th><th scope="col">내용</th><th scope="col">접수 일시</th><th scope="col">처리 기한</th><th scope="col">상태</th><th scope="col">관리</th></tr>
              </thead>
              <tbody>
                {query.data.map(item => (
                  <tr key={item.requestId}>
                    <td>{item.requestId}</td>
                    <td>{item.content.length > 60 ? `${item.content.slice(0, 60)}…` : item.content}</td>
                    <td>{formatDateTime(item.createdAt)}</td>
                    <td>{formatDateTime(item.dueAt)}</td>
                    <td><Badge tone={SUSPENSION_STATUS[item.status]?.tone}>{SUSPENSION_STATUS[item.status]?.label ?? item.status}</Badge></td>
                    <td>
                      <Link className="button" to={`/privacy-requests/${item.requestId}`}>
                        {item.status === 'RECEIVED' ? '처리하기' : '보기'}<span className="sr-only"> (요청 {item.requestId})</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <StateView title="보여 줄 요청이 없어요" />}
        <Pagination page={page} meta={query.meta} onChange={next => setSearchParams({ status: tab, page: String(next) })} />
      </QueryState>
    </>
  )
}
