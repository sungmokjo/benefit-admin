import { isOutcomeUnknown } from '../api/errors.js'
import { hasDraft, readDraft, removeDraft, writeDraft } from './draftStore.js'

// useDraft의 상태 전이입니다. React 없이 확인할 수 있게 분리했습니다.
export function freshDraft(value) {
  return { value, base: null, send: '', isRestored: false, isDirty: false, removed: null }
}

export function loadDraft(owner, formId, initial, storage, template = initial) {
  const saved = readDraft(owner, formId, template, storage)
  if (!saved) return freshDraft(initial)
  // 보내는 도중에 화면이 닫혔으면 반영됐는지 알 수 없습니다.
  return { ...freshDraft(saved.value), base: saved.base, send: saved.send && 'unknown', isRestored: true }
}

export function editDraft(draft, next, currentBase) {
  const value = typeof next === 'function' ? next(draft.value) : next
  return { ...draft, value, base: draft.base ?? currentBase, isDirty: true, removed: null }
}

export function isStaleDraft(draft, currentBase) {
  return draft.base !== null && currentBase !== null && draft.base !== currentBase
}

// 전송 전에 표시해 두고, 성공하면 지우고, 실패하면 반영 여부를 알 수 있는지 남깁니다.
export async function sendDraft(owner, formId, draft, currentBase, task, storage) {
  const entry = { value: draft.value, base: draft.base ?? currentBase, send: 'sending' }
  writeDraft(owner, formId, entry, storage)
  try {
    const result = await task()
    removeDraft(owner, formId, storage)
    return { result }
  } catch (error) {
    const send = isOutcomeUnknown(error) ? 'unknown' : ''
    // 그 사이 로그아웃으로 지워졌으면 되살리지 않습니다.
    if (hasDraft(owner, formId, storage)) {
      if (send || draft.isDirty || draft.isRestored) writeDraft(owner, formId, { ...entry, send }, storage)
      else removeDraft(owner, formId, storage)
    }
    return { error, send }
  }
}
