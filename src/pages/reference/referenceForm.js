export function emptyRow(key) {
  return { key, householdSize: '', bracket: '', amount: '', halfAmount: '' }
}

export function toCreateBody(form) {
  const isBracketed = form.refType === 'KOSAF_BRACKET_BOUNDARY'
  return {
    refType: form.refType,
    year: Number(form.year),
    rows: form.rows.map(row => ({
      householdSize: Number(row.householdSize),
      ...(isBracketed ? { bracket: row.bracket } : row.halfAmount && { halfAmount: Number(row.halfAmount) }),
      amount: Number(row.amount),
    })),
    effectiveFrom: form.effectiveFrom,
    effectiveTo: form.effectiveTo,
    sourceUrl: form.sourceUrl.trim(),
    announcedAt: form.announcedAt,
  }
}
