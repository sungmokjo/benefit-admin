// HB_ADMIN_MOCK_FIXTURE: 예시 모드 전용 가짜 데이터입니다. 배포 빌드에 들어가면 안 됩니다.
export const MARKER = 'HB_ADMIN_MOCK_FIXTURE'

// 로그인 시나리오. 값이 account면 로그인되고, signupRequired·cancel은 계정이 없습니다.
export const ACCOUNTS = {
  admin: { userId: 1, provider: 'KAKAO', email: 'admin@example.com', name: '예시 운영자', role: 'ADMIN' },
  user: { userId: 2, provider: 'KAKAO', email: 'user@example.com', name: '예시 회원', role: 'USER' },
}

export const SCENARIOS = [
  { value: 'admin', label: '운영자' },
  { value: 'user', label: '일반 회원' },
  { value: 'new', label: '가입 안 한 계정' },
  { value: 'cancel', label: '로그인 취소' },
]

export function createData() {
  const medianRows = [1, 2, 3].map(size => ({ householdSize: size, bracket: null, amount: size * 1000000, halfAmount: size * 500000 }))
  return {
    inquiries: Array.from({ length: 23 }, (_, index) => {
      const id = 1023 - index
      const answered = index % 4 === 3
      return {
        inquiryId: id,
        category: 'ETC',
        categoryLabel: '기타',
        title: `(예시) 문의 제목 ${id}`,
        content: '(예시) 문의 본문이에요.\n두 번째 줄이에요. <b>태그는 글자 그대로 보여야 해요</b>\n연락처: [가린 정보]',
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
      { referenceId: 3, refType: 'MEDIAN_INCOME', year: 2028, status: 'DRAFT', effectiveFrom: '2028-01-01', effectiveTo: '2028-12-31', rows: medianRows, sourceUrl: 'https://example.com/source', announcedAt: '2027-08-01', createdBy: '1', createdAt: '2026-12-02T10:00:00+09:00', approvedBy: null, approvedAt: null },
      { referenceId: 2, refType: 'MEDIAN_INCOME', year: 2027, status: 'DRAFT', effectiveFrom: '2027-01-01', effectiveTo: '2027-12-31', rows: medianRows, sourceUrl: 'https://example.com/source', announcedAt: '2026-08-01', createdBy: 'mock-other', createdAt: '2026-12-01T10:00:00+09:00', approvedBy: null, approvedAt: null },
      { referenceId: 1, refType: 'MEDIAN_INCOME', year: 2026, status: 'ACTIVE', effectiveFrom: '2026-01-01', effectiveTo: '2026-12-31', rows: medianRows, sourceUrl: 'https://example.com/source', announcedAt: '2025-08-01', createdBy: 'mock-other', createdAt: '2025-12-01T10:00:00+09:00', approvedBy: 'mock-approver', approvedAt: '2025-12-02T10:00:00+09:00' },
    ],
    legal: [
      { type: 'TERMS', version: '1.0', title: '(예시) 서비스 이용약관', content: '(예시) 약관 본문', effectiveFrom: '2026-01-01' },
    ],
    documentMasters: ['주민등록등본', '가족관계증명서', '임대차계약서 사본'].map((name, index) => ({ documentId: index + 1, name, issuer: null, issueUrl: null })),
    policyDocuments: {
      1: [
        { documentId: 1, name: '주민등록등본', requirement: 'REQUIRED', conditionText: null, conditionRule: null, govCheck: true, validityText: null, sourceText: '(예시) 원문 문구', needsAgencyCheck: false },
        { documentId: 3, name: '임대차계약서 사본', requirement: 'CONDITIONAL', conditionText: '(예시) 세대를 분리한 경우', conditionRule: { field: 'separateHousehold', operator: 'EQ', value: true }, govCheck: false, validityText: null, sourceText: '(예시) 원문 문구', needsAgencyCheck: false },
      ],
    },
    applicationSteps: {
      1: { steps: [{ no: 1, text: '(예시) 게시 전 초안 단계', sourceUrl: 'https://example.com/source' }], afterApply: ['(예시) 결과 확인'], verified: false, updatedAt: '2026-12-20T10:00:00+09:00' },
    },
    policies: [1, 2, 3].map(id => ({ policyId: id, name: `(예시) 정책 ${id}`, organization: '(예시) 기관' })),
  }
}
