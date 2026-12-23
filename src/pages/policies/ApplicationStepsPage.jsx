import { useParams } from 'react-router-dom'
import { policyApi } from '../../api/adminApi.js'
import QueryState from '../../components/QueryState.jsx'
import useQuery from '../../hooks/useQuery.js'
import { safeHttpUrl } from '../../lib/url.js'
import PolicyFrame from './PolicyFrame.jsx'
import StepsForm from './StepsForm.jsx'

function CurrentSteps({ policyId }) {
  const query = useQuery(`guide:${policyId}`, () => policyApi.applicationGuide(policyId))
  const items = query.data?.steps?.items ?? []
  return (
    <section className="panel">
      <h2>지금 사용자에게 보이는 절차</h2>
      <QueryState query={query} label="신청 절차">
        {items.length ? (
          <ol>
            {items.map(step => {
              const url = safeHttpUrl(step.sourceUrl)
              return (
                <li key={step.no}>
                  {step.text} {url && <a href={url} target="_blank" rel="noreferrer">출처<span className="sr-only"> ({step.no}단계)</span></a>}
                </li>
              )
            })}
          </ol>
        ) : <p className="muted">게시된 절차가 없어요. 게시하지 않은 초안은 여기서 볼 수 없어요.</p>}
        {query.data?.afterApply?.length > 0 && (
          <><h3>신청 후</h3><ul>{query.data.afterApply.map((text, index) => <li key={index}>{text}</li>)}</ul></>
        )}
      </QueryState>
    </section>
  )
}

export default function ApplicationStepsPage() {
  const { policyId } = useParams()
  return (
    <PolicyFrame policyId={policyId} current="steps">
      <div className="stack">
        <CurrentSteps policyId={policyId} />
        <StepsForm policyId={policyId} />
      </div>
    </PolicyFrame>
  )
}
