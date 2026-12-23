import { useParams } from 'react-router-dom'
import { inquiryApi } from '../../api/adminApi.js'
import PageHeader from '../../components/PageHeader.jsx'
import QueryState from '../../components/QueryState.jsx'
import { INQUIRY_TYPES, labelOf } from '../../config/serverEnums.js'
import useQuery from '../../hooks/useQuery.js'
import { formatDateTime } from '../../lib/format.js'
import AnswerForm from './AnswerForm.jsx'

export default function InquiryDetailPage() {
  const { inquiryId } = useParams()
  const query = useQuery(`inquiry:${inquiryId}`, () => inquiryApi.detail(inquiryId))
  const inquiry = query.data

  return (
    <>
      <PageHeader title={`문의 ${inquiryId}`} crumbs={[{ label: '1:1 문의', to: '/inquiries' }, { label: `문의 ${inquiryId}` }]} />
      <QueryState query={query} label="문의" notFound="문의를 찾을 수 없어요">
        {inquiry && (
          <div className="stack">
            <section className="panel">
              <h2>{inquiry.maskedTitle}</h2>
              <dl className="meta-list">
                <dt>유형</dt><dd>{labelOf(INQUIRY_TYPES, inquiry.type)}</dd>
                <dt>접수 일시</dt><dd>{formatDateTime(inquiry.createdAt)}</dd>
                {inquiry.answeredAt
                  ? <><dt>답변 일시</dt><dd>{formatDateTime(inquiry.answeredAt)}</dd></>
                  : <><dt>답변 기한</dt><dd>{formatDateTime(inquiry.dueAt)}</dd></>}
              </dl>
              <p className="quote plain-text">{inquiry.maskedBody}</p>
              <p className="muted">전화번호·이메일·주민등록번호·계좌번호는 서버가 가려서 보여 줘요.</p>
            </section>
            <AnswerForm key={inquiry.inquiryId} inquiry={inquiry} onSaved={query.reload} />
          </div>
        )}
      </QueryState>
    </>
  )
}
