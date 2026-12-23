import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { legalApi } from '../../api/adminApi.js'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import DraftNotice from '../../components/DraftNotice.jsx'
import ErrorAlert from '../../components/ErrorAlert.jsx'
import Field from '../../components/Field.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { labelOf, LEGAL_TYPES } from '../../config/serverEnums.js'
import useDraft from '../../hooks/useDraft.js'
import useSubmit from '../../hooks/useSubmit.js'
import { todayInSeoul } from '../../lib/format.js'

export default function LegalNewPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { value: form, setValue: setForm, send, notice } = useDraft('legal-new', () => ({
    type: LEGAL_TYPES.find(item => item.value === searchParams.get('type'))?.value ?? '',
    version: '', title: '', content: '', effectiveFrom: '',
  }))
  const [isConfirming, setConfirming] = useState(false)
  const { submit, isSubmitting, error } = useSubmit()
  const today = todayInSeoul()
  const errors = error?.code === 'LEGAL_DOCUMENT_VERSION_EXISTS'
    ? [{ field: 'version', message: error.message }]
    : error?.fieldErrors

  const bind = key => ({ value: form[key], onChange: event => setForm(current => ({ ...current, [key]: event.target.value })) })

  function handleReview(event) {
    event.preventDefault()
    setConfirming(true)
  }

  async function handleConfirm() {
    // 버전은 주소로 다시 찾는 값이라 앞뒤 공백 없이 보냅니다.
    const version = form.version.trim()
    const result = await submit(() => send(() => legalApi.create({ ...form, version })))
    setConfirming(false)
    if (result.ok) {
      navigate(`/legal-documents/${form.type}?version=${encodeURIComponent(version)}`, { state: { isCreated: true } })
    }
  }

  return (
    <>
      <PageHeader title="약관 새 버전 등록" description="약관 화면의 문서만 바뀌고 가입 동의·재동의에는 반영되지 않아요." crumbs={[{ label: '약관 문서', to: '/legal-documents' }, { label: '새 버전 등록' }]} />
      <form className="panel" onSubmit={handleReview}>
        <DraftNotice notice={notice} />
        <ErrorAlert error={error} title="등록하지 못했어요" visibleFields={['type', 'version', 'title', 'content', 'effectiveFrom']}
          unknownHint="다시 등록하기 전에 버전 목록을 확인해 주세요." />
        <div className="grid-form">
          <Field label="문서 종류" name="type" errors={errors}>
            {props => (
              <select {...props} required {...bind('type')}>
                <option value="">선택</option>
                {LEGAL_TYPES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            )}
          </Field>
          <Field label="버전" name="version" errors={errors} hint="20자 이내">
            {props => <input {...props} required pattern={String.raw`.*\S.*`} maxLength={20} {...bind('version')} />}
          </Field>
          <Field label="시행일" name="effectiveFrom" errors={errors} hint="오늘(한국 시간)부터 고를 수 있어요">
            {props => <input {...props} type="date" required min={today} {...bind('effectiveFrom')} />}
          </Field>
        </div>
        <Field label="제목" name="title" errors={errors} hint="100자 이내">
          {props => <input {...props} required maxLength={100} {...bind('title')} />}
        </Field>
        <Field label="본문" name="content" errors={errors} hint="서식 없는 글로 보여요">
          {props => <textarea {...props} required rows={16} {...bind('content')} />}
        </Field>
        <div className="actions">
          <button type="submit" className="button button-primary" disabled={isSubmitting}>등록 내용 확인하기</button>
        </div>
      </form>
      {isConfirming && (
        <ConfirmDialog title="새 버전을 등록할까요?" confirmLabel="등록하기" isSubmitting={isSubmitting}
          onClose={() => setConfirming(false)} onConfirm={handleConfirm}>
          <dl className="meta-list">
            <dt>문서 종류</dt><dd>{labelOf(LEGAL_TYPES, form.type)}</dd>
            <dt>버전</dt><dd>{form.version}</dd>
            <dt>제목</dt><dd>{form.title}</dd>
            <dt>시행일</dt><dd>{form.effectiveFrom}</dd>
          </dl>
          <p>{form.effectiveFrom === today ? '오늘 바로' : '시행일부터'} 약관 화면에 보여요. 약관 화면의 문서만 바뀌고 가입 동의·재동의에는 반영되지 않아요.</p>
          <p>등록한 문서는 고치거나 지울 수 없어요.</p>
        </ConfirmDialog>
      )}
    </>
  )
}
