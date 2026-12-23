import { useParams } from 'react-router-dom'
import { policyApi } from '../../api/adminApi.js'
import QueryState from '../../components/QueryState.jsx'
import useQuery from '../../hooks/useQuery.js'
import { formatDateTime } from '../../lib/format.js'
import { safeHttpUrl } from '../../lib/url.js'
import PolicyFrame from './PolicyFrame.jsx'
import StepsForm from './StepsForm.jsx'

function SavedSteps({ saved }) {
  return (
    <section className="panel">
      <h2>지금 저장된 절차</h2>
      <p className="muted">
        {saved.updatedAt
          ? `${saved.verified ? '게시 중' : '게시하지 않은 초안'} · ${formatDateTime(saved.updatedAt)} 저장`
          : '저장한 적이 없어요.'}
      </p>
      {saved.steps.length > 0 && (
        <ol>
          {saved.steps.map(step => {
            const url = safeHttpUrl(step.sourceUrl)
            return (
              <li key={step.no}>
                {step.text} {url && <a href={url} target="_blank" rel="noreferrer">출처<span className="sr-only"> ({step.no}단계)</span></a>}
              </li>
            )
          })}
        </ol>
      )}
      {saved.afterApply.length > 0 && (
        <><h3>신청 후</h3><ul>{saved.afterApply.map((text, index) => <li key={index}>{text}</li>)}</ul></>
      )}
    </section>
  )
}

function Steps({ policyId }) {
  const query = useQuery(`admin-steps:${policyId}`, () => policyApi.applicationSteps(policyId))
  return (
    <QueryState query={query} label="신청 절차">
      {query.data && (
        <div className="stack">
          <SavedSteps saved={query.data} />
          <StepsForm policyId={policyId} saved={query.data} isReloading={query.isLoading} onSaved={query.reload} />
        </div>
      )}
    </QueryState>
  )
}

export default function ApplicationStepsPage() {
  const { policyId } = useParams()
  return (
    <PolicyFrame policyId={policyId} current="steps">
      <Steps key={policyId} policyId={policyId} />
    </PolicyFrame>
  )
}
