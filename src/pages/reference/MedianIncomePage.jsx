import { referenceApi } from '../../api/adminApi.js'
import PageHeader from '../../components/PageHeader.jsx'
import QueryState from '../../components/QueryState.jsx'
import StateView from '../../components/StateView.jsx'
import useQuery from '../../hooks/useQuery.js'
import { formatAmount } from '../../lib/format.js'
import { safeHttpUrl } from '../../lib/url.js'

export default function MedianIncomePage() {
  const query = useQuery('median-income', () => referenceApi.medianIncome())
  const sourceUrl = safeHttpUrl(query.data?.source?.url)

  return (
    <>
      <PageHeader title="기준 중위소득 표" description="승인되어 사용자에게 공개 중인 값이에요."
        crumbs={[{ label: '기준값', to: '/reference-values' }, { label: '기준 중위소득 표' }]} />
      <QueryState query={query} label="기준 중위소득 표">
        {query.data?.years?.length ? (
          <div className="stack">
            {query.data.years.map(table => (
              <section key={table.year} className="panel">
                <h2>{table.year}년 (적용 시작 {table.effectiveFrom})</h2>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th scope="col">가구원 수</th><th scope="col">기준 중위소득(월)</th><th scope="col">50%</th></tr></thead>
                    <tbody>
                      {table.rows.map(row => (
                        <tr key={row.householdSize}><th scope="row">{row.householdSize}인</th><td>{formatAmount(row.amount)}</td><td>{formatAmount(row.halfAmount)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
            {sourceUrl && <p><a href={sourceUrl} target="_blank" rel="noreferrer">출처: {query.data.source.name}</a></p>}
          </div>
        ) : <StateView title="공개 중인 값이 없어요" />}
      </QueryState>
    </>
  )
}
