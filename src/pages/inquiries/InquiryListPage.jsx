import { Link, useSearchParams } from 'react-router-dom'
import { inquiryApi } from '../../api/adminApi.js'
import Badge from '../../components/Badge.jsx'
import LinkTabs from '../../components/LinkTabs.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import Pagination from '../../components/Pagination.jsx'
import QueryState from '../../components/QueryState.jsx'
import StateView from '../../components/StateView.jsx'
import useQuery from '../../hooks/useQuery.js'
import { formatDateTime, parsePage } from '../../lib/format.js'

const TABS = [
  { value: 'RECEIVED', label: '답변 대기' },
  { value: 'ANSWERED', label: '답변 완료' },
  { value: 'ALL', label: '전체' },
]

export default function InquiryListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.find(item => item.value === searchParams.get('status'))?.value ?? 'RECEIVED'
  const page = parsePage(searchParams.get('page'))
  const query = useQuery(`inquiries:${tab}:${page}`, () => inquiryApi.list({ status: tab === 'ALL' ? undefined : tab, page }), `inquiries:${tab}`)

  return (
    <>
      <PageHeader title="1:1 문의" description="답변을 기다리는 문의를 확인하고 답해 주세요." />
      <LinkTabs label="답변 상태" current={tab}
        tabs={TABS.map(item => ({ ...item, to: `?status=${item.value}`, count: query.meta?.totalElements }))} />
      <QueryState query={query} label="문의 목록">
        {query.data?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th scope="col">문의 번호</th><th scope="col">유형</th><th scope="col">제목</th><th scope="col">접수 일시</th><th scope="col">상태</th><th scope="col">관리</th></tr>
              </thead>
              <tbody>
                {query.data.map(item => (
                  <tr key={item.inquiryId}>
                    <td>{item.inquiryId}</td>
                    <td>{item.categoryLabel}</td>
                    <td>{item.title}</td>
                    <td>{formatDateTime(item.createdAt)}</td>
                    <td><Badge tone={item.status === 'ANSWERED' ? 'ok' : 'warn'}>{item.status === 'ANSWERED' ? '답변 완료' : '답변 대기'}</Badge></td>
                    <td>
                      <Link className="button" to={`/inquiries/${item.inquiryId}`}>
                        {item.status === 'ANSWERED' ? '보기' : '답변하기'}<span className="sr-only"> (문의 {item.inquiryId})</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <StateView title="보여 줄 문의가 없어요" />}
        <Pagination page={page} meta={query.meta} onChange={next => setSearchParams({ status: tab, page: String(next) })} />
      </QueryState>
    </>
  )
}
