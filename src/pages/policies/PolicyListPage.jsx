import { Link, useSearchParams } from 'react-router-dom'
import { policyApi } from '../../api/adminApi.js'
import PageHeader from '../../components/PageHeader.jsx'
import Pagination from '../../components/Pagination.jsx'
import QueryState from '../../components/QueryState.jsx'
import StateView from '../../components/StateView.jsx'
import useQuery from '../../hooks/useQuery.js'
import { parsePage } from '../../lib/format.js'

export default function PolicyListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const keyword = searchParams.get('keyword') ?? ''
  const page = parsePage(searchParams.get('page'))
  const query = useQuery(`policies:${keyword}:${page}`, () => policyApi.search({ keyword, page }), `policies:${keyword}`)

  function handleSearch(event) {
    event.preventDefault()
    const next = new FormData(event.currentTarget).get('keyword').trim()
    setSearchParams(next ? { keyword: next } : {})
  }

  return (
    <>
      <PageHeader title="정책 서류·신청 절차" description="정책을 골라 필요 서류나 신청 절차를 확인해요." />
      <form className="actions" role="search" onSubmit={handleSearch}>
        <label className="sr-only" htmlFor="keyword">정책 이름 검색</label>
        <div className="field">
          <input key={keyword} id="keyword" name="keyword" type="search" defaultValue={keyword} placeholder="정책 이름 검색" />
        </div>
        <button type="submit" className="button">검색</button>
      </form>
      <QueryState query={query} label="정책 목록">
        {query.data?.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th scope="col">번호</th><th scope="col">정책</th><th scope="col">기관</th><th scope="col">관리</th></tr></thead>
              <tbody>
                {query.data.map(item => (
                  <tr key={item.policyId}>
                    <td>{item.policyId}</td>
                    <td>{item.name}</td>
                    <td>{item.organization}</td>
                    <td>
                      <div className="actions">
                        <Link className="button" to={`/policies/${item.policyId}/documents`}>서류<span className="sr-only"> ({item.name})</span></Link>
                        <Link className="button" to={`/policies/${item.policyId}/application-steps`}>신청 절차<span className="sr-only"> ({item.name})</span></Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <StateView title="검색된 정책이 없어요" />}
        <Pagination page={page} meta={query.meta} onChange={next => setSearchParams({ ...(keyword && { keyword }), page: String(next) })} />
      </QueryState>
    </>
  )
}
