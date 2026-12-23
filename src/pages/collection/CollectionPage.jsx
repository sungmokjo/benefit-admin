import { useState } from 'react'
import { collectionApi } from '../../api/adminApi.js'
import { isOutcomeUnknown } from '../../api/errors.js'
import AlertBox from '../../components/AlertBox.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import Field from '../../components/Field.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { COLLECTION_SOURCES, labelOf } from '../../config/serverEnums.js'
import useSubmit from '../../hooks/useSubmit.js'
import { todayInSeoul } from '../../lib/format.js'

export default function CollectionPage() {
  const [source, setSource] = useState('')
  const [mode, setMode] = useState('INCREMENTAL')
  const [since, setSince] = useState('')
  const [isConfirming, setConfirming] = useState(false)
  const [accepted, setAccepted] = useState(null)
  const { submit, isSubmitting, error } = useSubmit()

  function handleReview(event) {
    event.preventDefault()
    setAccepted(null)
    setConfirming(true)
  }

  async function handleConfirm() {
    const body = { mode, ...(mode === 'INCREMENTAL' && since && { since }) }
    const result = await submit(() => collectionApi.run(source, body))
    setConfirming(false)
    if (result.ok) setAccepted({ source, runId: result.value.data?.runId })
  }

  return (
    <>
      <PageHeader title="수집 실행" description="원천의 정책 정보를 지금 가져와요. 진행 상황을 조회하는 API는 아직 없어요." />
      <form className="panel" onSubmit={handleReview}>
        {accepted && (
          <AlertBox tone="ok" title="수집 요청이 접수됐어요">
            {labelOf(COLLECTION_SOURCES, accepted.source)} · 실행 번호 {accepted.runId}. 끝났는지는 이 화면에서 알 수 없어요.
          </AlertBox>
        )}
        {isOutcomeUnknown(error) ? (
          <AlertBox title="접수 여부를 알 수 없어요">
            서버 응답을 받지 못했어요. 이미 수집이 시작됐을 수 있으니 바로 다시 실행하지 말고, 서버 기록을 확인해 주세요.
          </AlertBox>
        ) : <ErrorAlert error={error} title="수집을 시작하지 못했어요" visibleFields={['since']} />}
        <Field label="원천" name="source" errors={error?.fieldErrors}>
          {props => (
            <select {...props} required value={source} onChange={event => setSource(event.target.value)}>
              <option value="">선택</option>
              {COLLECTION_SOURCES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          )}
        </Field>
        <fieldset>
          <legend>범위</legend>
          <div className="choices">
            <label><input type="radio" name="mode" checked={mode === 'INCREMENTAL'} onChange={() => setMode('INCREMENTAL')} />바뀐 것만</label>
            <label><input type="radio" name="mode" checked={mode === 'FULL'} onChange={() => setMode('FULL')} />전체</label>
          </div>
        </fieldset>
        {mode === 'INCREMENTAL' && (
          <Field label="기준일(선택)" name="since" errors={error?.fieldErrors} hint="비우면 마지막으로 성공한 수집일부터 가져와요">
            {props => <input {...props} type="date" max={todayInSeoul()} value={since} onChange={event => setSince(event.target.value)} />}
          </Field>
        )}
        <div className="actions">
          <button type="submit" className="button button-primary" disabled={isSubmitting}>실행 내용 확인하기</button>
        </div>
      </form>
      {isConfirming && (
        <ConfirmDialog title="지금 수집을 실행할까요?" confirmLabel="수집 시작하기" isSubmitting={isSubmitting}
          onClose={() => setConfirming(false)} onConfirm={handleConfirm}>
          <p>{labelOf(COLLECTION_SOURCES, source)} · {mode === 'FULL' ? '전체' : `바뀐 것만${since ? ` (${since}부터)` : ''}`}</p>
          <p>시작한 수집은 멈출 수 없고, 원천 API 호출 한도를 써요.</p>
        </ConfirmDialog>
      )}
    </>
  )
}
