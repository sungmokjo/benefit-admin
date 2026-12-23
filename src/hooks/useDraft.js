import { useCallback, useEffect, useState } from 'react'
import useSession from '../auth/useSession.js'
import { editDraft, freshDraft, isStaleDraft, loadDraft, sendDraft } from '../lib/draftState.js'
import { removeDraft, writeDraft } from '../lib/draftStore.js'

// 입력할 때마다 계정별 초안을 남기는 useState입니다. 전송은 send로 감쌉니다.
// template: 저장된 초안의 모양 검사(없으면 처음 값의 모양).
// base: 작성의 바탕이 된 서버 값. 초안을 쓴 뒤 달라지면 notice.isStale이 됩니다.
export default function useDraft(formId, createInitial, base = null, template) {
  const { user } = useSession()
  const owner = user?.subject
  const currentBase = base === null ? null : JSON.stringify(base)
  const [draft, setDraft] = useState(() => loadDraft(owner, formId, createInitial(), undefined, template))

  useEffect(() => {
    if (draft.isDirty) writeDraft(owner, formId, { value: draft.value, base: draft.base, send: draft.send })
  }, [draft, owner, formId])

  const setValue = useCallback(next => setDraft(current => editDraft(current, next, currentBase)), [currentBase])

  async function send(task) {
    const { result, error, send: sendState } = await sendDraft(owner, formId, draft, currentBase, task)
    if (!error) {
      setDraft(current => ({ ...current, base: null, send: '', isRestored: false, isDirty: false, removed: null }))
      return result
    }
    setDraft(current => ({ ...current, send: sendState, isDirty: current.isDirty || sendState === 'unknown' }))
    throw error
  }

  function discard() {
    removeDraft(owner, formId)
    setDraft({ ...freshDraft(createInitial()), removed: draft })
  }

  function undo() {
    setDraft({ ...draft.removed, isDirty: true, removed: null })
  }

  return {
    value: draft.value,
    setValue,
    send,
    notice: {
      isRestored: draft.isRestored,
      isStale: isStaleDraft(draft, currentBase),
      isSendUnknown: draft.send === 'unknown',
      isRemoved: !!draft.removed,
      onDiscard: discard,
      onUndo: undo,
    },
  }
}
