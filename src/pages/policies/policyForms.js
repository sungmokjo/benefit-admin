import { ApiError } from '../../api/errors.js'
import { hasSameShape } from '../../lib/draftStore.js'

export function emptyDocument(key) {
  return {
    key, documentId: '', requirement: 'REQUIRED', sourceText: '', conditionText: '', validityText: '',
    govCheck: false, needsAgencyCheck: false, ruleField: '', ruleOperator: '', ruleValue: '',
    ruleSource: '', // 서버에 저장돼 있던 판정 값(JSON). 값의 타입을 지키는 데 씁니다.
  }
}

const isListOperator = operator => operator === 'IN' || operator === 'NOT_IN'
const toRuleText = value => (Array.isArray(value) ? value.join(', ') : String(value ?? ''))

// 저장된 서류를 입력 형태로 바꿉니다. 하나도 없으면 빈 줄 하나.
export function toDocumentRows(documents) {
  if (!documents.length) return [emptyDocument(0)]
  return documents.map((item, key) => ({
    key,
    documentId: String(item.documentId),
    requirement: item.requirement,
    sourceText: item.sourceText ?? '',
    conditionText: item.conditionText ?? '',
    validityText: item.validityText ?? '',
    govCheck: item.govCheck,
    needsAgencyCheck: item.needsAgencyCheck,
    ruleField: item.conditionRule?.field ?? '',
    ruleOperator: item.conditionRule?.operator ?? '',
    ruleValue: toRuleText(item.conditionRule?.value),
    ruleSource: item.conditionRule ? JSON.stringify(item.conditionRule.value) : '',
  }))
}

// IN/NOT_IN은 목록, 크기 비교는 숫자, 그 밖에는 값 하나를 보냅니다(PolicyDocumentAdminService 검사 기준).
// 손대지 않은 값은 저장돼 있던 그대로, 고친 값은 원래 타입을 따릅니다. 새 규칙의 true/false는 참·거짓입니다.
function toRuleValue(operator, raw, source) {
  // Number('  ')는 0이라서, 빈 값은 null로 보내 서버가 거절하게 합니다.
  if (['GT', 'GTE', 'LT', 'LTE'].includes(operator)) return raw.trim() ? Number(raw) : null
  const original = source ? JSON.parse(source) : undefined
  const isList = isListOperator(operator)
  if (original !== undefined && Array.isArray(original) === isList && toRuleText(original) === raw) return original
  const type = typeof [original].flat()[0]
  const convert = item => {
    if ((type === 'boolean' || type === 'undefined') && (item === 'true' || item === 'false')) return item === 'true'
    if (type === 'number' && item && Number.isFinite(Number(item))) return Number(item)
    return item
  }
  if (isList) return raw.split(',').map(item => item.trim()).filter(Boolean).map(convert)
  return convert(raw.trim())
}

// 판정 항목·연산자·값 중 하나라도 있으면 규칙을 쓰는 것으로 봅니다. 하나만 비었다고 규칙을 지우지 않습니다.
export const hasRuleInput = row => !!(row.ruleField.trim() || row.ruleOperator || row.ruleValue.trim())

// 저장은 전체를 교체하므로, 보내기 직전에 다시 조회해 화면이 바탕으로 한 값과 같은지 봅니다.
export async function assertUnchanged(fetchLatest, expected) {
  let latest
  try {
    latest = await fetchLatest()
  } catch (cause) {
    throw new ApiError('지금 저장된 내용을 확인하지 못해 저장하지 않았어요. 잠시 후 다시 시도해 주세요.', { code: 'PRECHECK_FAILED', cause })
  }
  if (JSON.stringify(latest) !== JSON.stringify(expected)) {
    throw new ApiError('그 사이 저장된 내용이 바뀌어 저장하지 않았어요. 바뀐 내용을 확인해 주세요.', { code: 'CHANGED_ELSEWHERE' })
  }
}

// 서류는 0건으로도 저장할 수 있어, 빈 목록의 초안도 살립니다.
export function isDocumentsDraft(value) {
  return Array.isArray(value?.rows) && value.rows.every(row => hasSameShape(row, emptyDocument(0)))
}

export const emptyStep = key => ({ key, text: '', sourceUrl: '' })

export function toStepsForm({ steps, afterApply, verified }) {
  return {
    steps: steps.length ? steps.map((step, key) => ({ key, text: step.text, sourceUrl: step.sourceUrl ?? '' })) : [emptyStep(0)],
    afterApply: afterApply.join('\n'),
    verified,
  }
}

export function isStepsDraft(value) {
  return Array.isArray(value?.steps) && value.steps.every(step => hasSameShape(step, emptyStep(0)))
    && typeof value.afterApply === 'string' && typeof value.verified === 'boolean'
}

export function toDocumentsBody(rows) {
  return {
    documents: rows.map(row => {
      const hasRule = row.requirement === 'CONDITIONAL' && hasRuleInput(row)
      return {
        documentId: Number(row.documentId),
        requirement: row.requirement,
        conditionText: row.conditionText.trim() || null,
        conditionRule: hasRule
          ? { field: row.ruleField.trim(), operator: row.ruleOperator, value: toRuleValue(row.ruleOperator, row.ruleValue, row.ruleSource) }
          : null,
        govCheck: row.govCheck,
        validityText: row.validityText.trim() || null,
        sourceText: row.sourceText.trim(),
        needsAgencyCheck: row.needsAgencyCheck,
      }
    }),
  }
}

export function toStepsBody(steps, afterApplyText, verified) {
  return {
    steps: steps.map((step, index) => ({ no: index + 1, text: step.text.trim(), sourceUrl: step.sourceUrl.trim() })),
    afterApply: afterApplyText.split('\n').map(line => line.trim()).filter(Boolean),
    verified,
  }
}
