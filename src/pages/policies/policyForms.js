export function emptyDocument(key) {
  return {
    key, documentId: '', requirement: 'REQUIRED', sourceText: '', conditionText: '', validityText: '',
    govCheck: false, needsAgencyCheck: false, ruleField: '', ruleOperator: '', ruleValue: '',
  }
}

// IN/NOT_IN은 목록, 크기 비교는 숫자, 그 밖에는 값 하나를 보냅니다(PolicyDocumentAdminService 검사 기준).
function toRuleValue(operator, raw) {
  if (operator === 'IN' || operator === 'NOT_IN') return raw.split(',').map(item => item.trim()).filter(Boolean)
  if (['GT', 'GTE', 'LT', 'LTE'].includes(operator)) return Number(raw)
  return raw.trim()
}

export function toDocumentsBody(rows) {
  return {
    documents: rows.map(row => {
      const hasRule = row.requirement === 'CONDITIONAL' && row.ruleField && row.ruleOperator
      return {
        documentId: Number(row.documentId),
        requirement: row.requirement,
        conditionText: row.conditionText.trim() || null,
        conditionRule: hasRule
          ? { field: row.ruleField.trim(), operator: row.ruleOperator, value: toRuleValue(row.ruleOperator, row.ruleValue) }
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
