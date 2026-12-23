import { useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { referenceApi } from '../../api/adminApi.js'
import { ApiError } from '../../api/errors.js'
import { can, PERMISSION } from '../../auth/roles.js'
import AlertBox from '../../components/AlertBox.jsx'
import BlockableButton from '../../components/BlockableButton.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import QueryState from '../../components/QueryState.jsx'
import { BLOCKED_ACTIONS } from '../../config/blockedActions.js'
import { labelOf, REFERENCE_STATUSES, REFERENCE_TYPES } from '../../config/serverEnums.js'
import useQuery from '../../hooks/useQuery.js'
import useSubmit from '../../hooks/useSubmit.js'
import { formatDateTime } from '../../lib/format.js'
import { safeHttpUrl } from '../../lib/url.js'

async function findReference(referenceId) {
  const { data } = await referenceApi.list()
  const item = data?.items?.find(entry => String(entry.referenceId) === referenceId)
  if (!item) throw new ApiError('목록에서 찾지 못했어요.', { status: 404, code: 'NOT_FOUND' })
  return { data: item }
}

export default function ReferenceDetailPage({ user }) {
  const { referenceId } = useParams()
  const location = useLocation()
  const [isConfirming, setConfirming] = useState(false)
  const [isApproved, setApproved] = useState(false)
  const { submit, isSubmitting, error } = useSubmit()
  const query = useQuery(`reference:${referenceId}`, () => findReference(referenceId))
  const item = query.data
  const sourceUrl = safeHttpUrl(item?.sourceUrl)

  async function handleApprove() {
    const result = await submit(() => referenceApi.approve(item.referenceId))
    setConfirming(false)
    if (result.ok) setApproved(true)
    if (result.ok || result.error?.status === 409) query.reload()
  }

  return (
    <>
      <PageHeader title={`기준값 ${referenceId}`} crumbs={[{ label: '기준값', to: '/reference-values' }, { label: `기준값 ${referenceId}` }]} />
      <div className="stack">
        {location.state?.isCreated && <AlertBox tone="ok" title="기준값을 등록했어요. 다른 운영자의 승인을 기다려요" />}
        {isApproved && <AlertBox tone="ok" title="기준값을 승인했어요" />}
        <ErrorAlert error={error} title="승인하지 못했어요" unknownHint="목록에서 상태를 확인해 주세요." />
        <QueryState query={query} label="기준값" notFound="기준값을 찾을 수 없어요">
          {item && (
            <section className="panel">
              <dl className="meta-list">
                <dt>유형</dt><dd>{labelOf(REFERENCE_TYPES, item.refType)}</dd>
                <dt>연도</dt><dd>{item.year}</dd>
                <dt>상태</dt><dd>{labelOf(REFERENCE_STATUSES, item.status)}</dd>
                <dt>적용 기간</dt><dd>{item.effectiveFrom} ~ {item.effectiveTo}</dd>
                <dt>행 수</dt><dd>{item.rows}</dd>
                <dt>고시일</dt><dd>{item.announcedAt}</dd>
                <dt>출처</dt><dd>{sourceUrl ? <a href={sourceUrl} target="_blank" rel="noreferrer">{item.sourceUrl}</a> : item.sourceUrl}</dd>
                <dt>등록</dt><dd>{item.createdBy} · {formatDateTime(item.createdAt)}</dd>
                {item.approvedBy && <><dt>승인</dt><dd>{item.approvedBy} · {formatDateTime(item.approvedAt)}</dd></>}
              </dl>
              <p className="muted">행별 금액을 보여 주는 조회 API가 아직 없어요.</p>
              {item.status === 'DRAFT' && can(user.roles, PERMISSION.approve) && (
                <BlockableButton reason={BLOCKED_ACTIONS.approveReference} disabled={isSubmitting} onClick={() => setConfirming(true)}>
                  승인 내용 확인하기
                </BlockableButton>
              )}
            </section>
          )}
        </QueryState>
      </div>
      {isConfirming && item && (
        <ConfirmDialog title="이 기준값을 승인할까요?" confirmLabel="승인하기" isSubmitting={isSubmitting}
          onClose={() => setConfirming(false)} onConfirm={handleApprove}>
          <p>승인하면 판정에 쓰이고 되돌릴 수 없어요.</p>
          <dl className="meta-list">
            <dt>유형</dt><dd>{labelOf(REFERENCE_TYPES, item.refType)} {item.year}</dd>
            <dt>적용 기간</dt><dd>{item.effectiveFrom} ~ {item.effectiveTo}</dd>
            <dt>고시일</dt><dd>{item.announcedAt}</dd>
            <dt>출처</dt><dd className="mono">{item.sourceUrl}</dd>
          </dl>
        </ConfirmDialog>
      )}
    </>
  )
}
