// HB_ADMIN_MOCK_FIXTURE: 예시 모드 전용 가짜 데이터입니다. 배포 빌드에 들어가면 안 됩니다.
export const MARKER = 'HB_ADMIN_MOCK_FIXTURE'

export const ACCOUNTS = {
  'editor@example.com': { name: '예시 검수자', roles: ['ROLE_ADMIN_EDITOR'] },
  'approver@example.com': { name: '예시 승인자', roles: ['ROLE_ADMIN_APPROVER'] },
  'manager@example.com': { name: '예시 관리자', roles: ['ROLE_ADMIN_MANAGER'] },
  'admin@example.com': { name: '예시 전체권한', roles: ['ROLE_ADMIN_EDITOR', 'ROLE_ADMIN_APPROVER'] },
  'new@example.com': { name: '예시 신규', roles: ['ROLE_ADMIN_EDITOR'], otpSetupRequired: true },
  'setupfail@example.com': { name: '예시 등록실패', roles: ['ROLE_ADMIN_EDITOR'], otpSetupRequired: true },
  'blocked@example.com': { name: '예시 차단', roles: [], ipBlocked: true },
}

export function createData() {
  return {
    inquiries: Array.from({ length: 23 }, (_, index) => {
      const id = 1023 - index
      const answered = index % 4 === 3
      return {
        inquiryId: id,
        category: 'ETC',
        categoryLabel: '기타',
        title: `(예시) 문의 제목 ${id}`,
        content: '(예시) 문의 본문이에요.\n두 번째 줄이에요. <b>태그는 글자 그대로 보여야 해요</b>',
        replyEmail: null,
        status: answered ? 'ANSWERED' : 'RECEIVED',
        answer: answered ? '(예시) 답변이에요.' : null,
        answeredAt: answered ? '2026-12-20T11:00:00+09:00' : null,
        createdAt: '2026-12-19T09:30:00+09:00',
      }
    }),
    suspensions: [1, 2, 3].map(id => ({
      requestId: id,
      content: `(예시) 처리 정지를 원하는 내용 ${id}`,
      status: id === 3 ? 'COMPLETED' : 'RECEIVED',
      resultMessage: id === 3 ? '(예시) 처리 결과 안내' : null,
      createdAt: '2026-12-18T10:00:00+09:00',
      dueAt: '2026-12-28T10:00:00+09:00',
      processedAt: id === 3 ? '2026-12-20T10:00:00+09:00' : null,
    })),
    references: [
      { referenceId: 2, refType: 'MEDIAN_INCOME', year: 2027, status: 'DRAFT', effectiveFrom: '2027-01-01', effectiveTo: '2027-12-31', rows: 6, sourceUrl: 'https://example.com/source', announcedAt: '2026-08-01', createdBy: 'mock-other', createdAt: '2026-12-01T10:00:00+09:00', approvedBy: null, approvedAt: null },
      { referenceId: 1, refType: 'MEDIAN_INCOME', year: 2026, status: 'ACTIVE', effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31', rows: 6, sourceUrl: 'https://example.com/source', announcedAt: '2025-08-01', createdBy: 'mock-other', createdAt: '2025-12-01T10:00:00+09:00', approvedBy: 'mock-approver', approvedAt: '2025-12-02T10:00:00+09:00' },
    ],
    legal: [
      { type: 'TERMS', version: '1.0', title: '(예시) 서비스 이용약관', content: '(예시) 약관 본문', effectiveFrom: '2026-01-01' },
    ],
    policies: [1, 2, 3].map(id => ({ policyId: id, name: `(예시) 정책 ${id}`, organization: '(예시) 기관' })),
  }
}
