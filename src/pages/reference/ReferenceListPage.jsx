import { Link, useSearchParams } from 'react-router-dom'
import { referenceApi } from '../../api/adminApi.js'
import Badge from '../../components/Badge.jsx'
import LinkTabs from '../../components/LinkTabs.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import QueryState from '../../components/QueryState.jsx'
import StateView from '../../components/StateView.jsx'
import { BLOCKED_ACTIONS } from '../../config/blockedActions.js'
import { labelOf, REFERENCE_STATUSES, REFERENCE_TYPES } from '../../config/serverEnums.js'
import useQuery from '../../hooks/useQuery.js'

const TABS = [{ value: '', label: '전체' }, ...REFERENCE_STATUSES]

export default function ReferenceListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const status = TABS.find(item => item.value === (searchParams.get('status') ?? ''))?.value ?? ''
  const refType = REFERENCE_TYPES.find(item => item.value === searchParams.get('refType'))?.value ?? ''
  const query = useQuery(`references:${status}:${refType}`, () => referenceApi.list({ status, refType }))

  function tabUrl(value) {
    return `?${new URLSearchParams({ ...(value && { status: value }), ...(refType && { refType }) })}`
  }

  function handleTypeChange(event) {
    const next = event.target.value
    setSearchParams({ ...(status && { status }), ...(next && { refType: next }) })
  }

  return (
    <>
      <PageHeader title="기준값" description="판정에 쓰는 기준값이에요. 등록한 운영자가 아닌 다른 운영자가 승인해야 쓰여요."
        action={(
          <div className="actions">
            <Link className="button" to="/reference-values/median-income">적용 중인 중위소득 표</Link>
            <Link className="button button-primary" to="/reference-values/new">기준값 등록하기</Link>
          </div>
        )} />
      <LinkTabs label="승인 상태" current={status}
        tabs={TABS.map(item => ({ ...item, to: tabUrl(item.value), count: query.data?.items?.length }))} />
      <div className="field">
        <label htmlFor="refType">유형</label>
        <select id="refType" value={refType} onChange={handleTypeChange}>
          <option value="">전체 유형</option>
          {REFERENCE_TYPES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </div>
      <QueryState query={query} label="기준값 목록">
        {query.data?.items?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th scope="col">유형</th><th scope="col">연도</th><th scope="col">적용 기간</th><th scope="col">행 수</th><th scope="col">등록한 운영자</th><th scope="col">상태</th><th scope="col">관리</th></tr>
              </thead>
              <tbody>
                {query.data.items.map(item => (
                  <tr key={item.referenceId}>
                    <td>{labelOf(REFERENCE_TYPES, item.refType)}</td>
                    <td>{item.year}</td>
                    <td>{item.effectiveFrom} ~ {item.effectiveTo}</td>
                    <td>{item.rows}</td>
                    <td>{item.createdBy}</td>
                    <td>
                      <Badge tone={REFERENCE_STATUSES.find(entry => entry.value === item.status)?.tone}>{labelOf(REFERENCE_STATUSES, item.status)}</Badge>
                      {item.status === 'DRAFT' && BLOCKED_ACTIONS.approveReference && <span className="hint"> 지금은 승인 불가</span>}
                    </td>
                    <td><Link className="button" to={`/reference-values/${item.referenceId}`}>보기<span className="sr-only"> (기준값 {item.referenceId})</span></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <StateView title="보여 줄 기준값이 없어요" />}
      </QueryState>
    </>
  )
}
