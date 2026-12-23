import { useParams } from 'react-router-dom'
import { inquiryApi } from '../../api/adminApi.js'
import PageHeader from '../../components/PageHeader.jsx'
import QueryState from '../../components/QueryState.jsx'
import useFoundItem from '../../hooks/useFoundItem.js'
import { formatDateTime } from '../../lib/format.js'
import AnswerForm from './AnswerForm.jsx'

export default function InquiryDetailPage() {
  const { inquiryId } = useParams()
  const query = useFoundItem(`inquiry:${inquiryId}`, inquiryApi.list, item => String(item.inquiryId) === inquiryId)
  const inquiry = query.data

  return (
    <>
      <PageHeader title={`문의 ${inquiryId}`} crumbs={[{ label: '1:1 문의', to: '/inquiries' }, { label: `문의 ${inquiryId}` }]} />
      <QueryState query={query} label="문의" notFound="문의를 찾을 수 없어요">
        {inquiry && (
          <div className="stack">
            <section className="panel">
              <h2>{inquiry.title}</h2>
              <dl className="meta-list">
                <dt>유형</dt><dd>{inquiry.categoryLabel}</dd>
                <dt>접수 일시</dt><dd>{formatDateTime(inquiry.createdAt)}</dd>
                {inquiry.answeredAt && <><dt>답변 일시</dt><dd>{formatDateTime(inquiry.answeredAt)}</dd></>}
                {/* 메일 주소는 답변에 필요 없어 화면에 내보이지 않습니다. */}
                <dt>답변 메일</dt><dd>{inquiry.replyEmail ? '받음' : '받지 않음'}</dd>
              </dl>
              <p className="quote plain-text">{inquiry.content}</p>
            </section>
            <AnswerForm key={inquiry.inquiryId} inquiry={inquiry} onSaved={query.reload} />
          </div>
        )}
      </QueryState>
    </>
  )
}
