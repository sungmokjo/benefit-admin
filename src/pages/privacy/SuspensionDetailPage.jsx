import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { suspensionApi } from '../../api/adminApi.js'
import useSession from '../../auth/useSession.js'
import AlertBox from '../../components/AlertBox.jsx'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import QueryState from '../../components/QueryState.jsx'
import useFoundItem from '../../hooks/useFoundItem.js'
import { removeDraft } from '../../lib/draftStore.js'
import { formatDateTime } from '../../lib/format.js'
import ProcessForm from './ProcessForm.jsx'
import { NOT_EXECUTED_NOTICE, SUSPENSION_STATUS } from './status.js'

export default function SuspensionDetailPage() {
  const { requestId } = useParams()
  const query = useFoundItem(`suspension:${requestId}`, suspensionApi.list, item => String(item.requestId) === requestId)
  const [processResult, setProcessResult] = useState(null)
  const request = query.data
  const { user } = useSession()
  const isProcessed = !!request && request.status !== 'RECEIVED'

  // 처리가 끝난 요청은 더 보낼 수 없어 남은 초안을 지웁니다.
  useEffect(() => {
    if (isProcessed) removeDraft(user?.subject, `suspension-process:${requestId}`)
  }, [isProcessed, requestId, user?.subject])

  function handleProcessed(error) {
    setProcessResult({ error })
    query.reload()
  }

  return (
    <>
      <PageHeader title={`처리 정지 요청 ${requestId}`}
        crumbs={[{ label: '처리 정지 요청', to: '/privacy-requests' }, { label: `요청 ${requestId}` }]} />
      <div className="stack">
        <AlertBox tone="info">{NOT_EXECUTED_NOTICE}</AlertBox>
        {processResult && !processResult.error && <AlertBox tone="ok" title="처리 결과를 기록했어요" />}
        <ErrorAlert error={processResult?.error} title="처리할 수 없었어요. 최신 상태를 다시 불러왔어요" />
        <QueryState query={query} label="요청" notFound="요청을 찾을 수 없어요">
          {request && (
            <div className="stack">
              <section className="panel">
                <dl className="meta-list">
                  <dt>상태</dt><dd>{SUSPENSION_STATUS[request.status]?.label ?? request.status}</dd>
                  <dt>접수 일시</dt><dd>{formatDateTime(request.createdAt)}</dd>
                  <dt>처리 기한</dt><dd>{formatDateTime(request.dueAt)}</dd>
                  {request.processedAt && <><dt>처리 일시</dt><dd>{formatDateTime(request.processedAt)}</dd></>}
                </dl>
                <p className="quote plain-text">{request.content}</p>
                {request.resultMessage && <><h3>안내한 내용</h3><p className="plain-text">{request.resultMessage}</p></>}
              </section>
              {request.status === 'RECEIVED' && (
                <ProcessForm key={request.requestId} request={request} onProcessed={handleProcessed} />
              )}
            </div>
          )}
        </QueryState>
      </div>
    </>
  )
}
