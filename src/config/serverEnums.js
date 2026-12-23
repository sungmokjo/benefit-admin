// 아래 값들은 조회 API가 없어 서버 코드(benefit-server develop)를 옮겨 적었습니다. 서버가 바뀌면 함께 고칩니다.

// 출처: db/migration/V26__seed_document_masters.sql (id는 입력 순서대로 1부터)
export const DOCUMENT_MASTERS = [
  '주민등록등본', '주민등록초본', '가족관계증명서', '기본증명서', '혼인관계증명서', '소득금액증명',
  '건강보험료 납부확인서', '건강보험 자격득실 확인서', '재학증명서', '성적증명서', '임대차계약서 사본',
  '월세 이체 내역', '통장 사본', '신분증 사본', '졸업증명서', '고용보험 피보험자격 이력내역서',
].map((name, index) => ({ id: index + 1, name }))

// 출처: DocumentRequirement.java, ConditionOperator.java
export const DOCUMENT_REQUIREMENTS = [
  { value: 'REQUIRED', label: '필수' },
  { value: 'OPTIONAL', label: '선택' },
  { value: 'CONDITIONAL', label: '조건부' },
]
export const CONDITION_OPERATORS = ['EQ', 'NE', 'IN', 'NOT_IN', 'GT', 'GTE', 'LT', 'LTE']

// 출처: InquiryType.java (상세 조회의 type. 목록의 category와 이름이 다릅니다)
export const INQUIRY_TYPES = [
  { value: 'RESULT', label: '판정 결과' },
  { value: 'POLICY', label: '정책 정보 오류' },
  { value: 'ACCOUNT', label: '회원·계정' },
  { value: 'PRIVACY', label: '개인정보' },
  { value: 'ETC', label: '기타' },
]

// 출처: LegalDocumentType.java
export const LEGAL_TYPES = [
  { value: 'TERMS', label: '서비스 이용약관' },
  { value: 'PRIVACY_POLICY', label: '개인정보 처리방침' },
  { value: 'PRIVACY_REQUIRED', label: '개인정보 수집·이용 동의' },
  { value: 'SENSITIVE', label: '민감정보 처리 동의' },
  { value: 'NOTIFICATION', label: '맞춤 알림 수신 동의' },
  { value: 'DOCUMENT_UPLOAD', label: '서류 업로드 처리 동의' },
]

// 출처: CollectionSource.java (MANUAL은 수집 대상이 아님)
export const COLLECTION_SOURCES = [
  { value: 'GOV24', label: '정부24 공공서비스(혜택) 정보' },
  { value: 'BOKJIRO_CENTRAL', label: '복지로 복지서비스 정보' },
  { value: 'BOKJIRO_LOCAL', label: '복지로 지자체 복지서비스 정보' },
  { value: 'YOUTH_CENTER', label: '온통청년 청년정책 정보' },
  { value: 'KOSAF', label: '한국장학재단 학자금지원정보' },
]

// 출처: ReferenceType.java, ReferenceStatus.java, KosafBracket.java
export const REFERENCE_TYPES = [
  { value: 'MEDIAN_INCOME', label: '기준 중위소득' },
  { value: 'KOSAF_BRACKET_BOUNDARY', label: '학자금 지원구간 경곗값' },
]
export const REFERENCE_STATUSES = [
  { value: 'DRAFT', label: '승인 대기', tone: 'warn' },
  { value: 'ACTIVE', label: '승인됨', tone: 'ok' },
  { value: 'RETIRED', label: '사용 안 함', tone: 'gray' },
]
export const KOSAF_BRACKETS = [
  { value: 'GA', label: 'GA(가)' },
  { value: 'NA', label: 'NA(나)' },
  { value: 'DA', label: 'DA(다)' },
  { value: 'RA', label: 'RA(라)' },
  { value: 'MA', label: 'MA(마)' },
]

export function labelOf(options, value) {
  return options.find(option => option.value === value)?.label ?? value
}
