export const MENU = [
  {
    label: '콘텐츠',
    items: [{ to: '/legal-documents', label: '약관 문서', icon: 'file' }],
  },
  {
    label: '고객 응대',
    items: [
      { to: '/inquiries', label: '1:1 문의', icon: 'chat' },
      { to: '/privacy-requests', label: '처리 정지 요청', icon: 'shield' },
    ],
  },
  {
    label: '정책 데이터',
    items: [
      { to: '/reference-values', label: '기준값', icon: 'won' },
      { to: '/policies', label: '서류·신청 절차', icon: 'list' },
      { to: '/collection', label: '수집 실행', icon: 'refresh' },
    ],
  },
]
