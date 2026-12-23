// 작성 중인 글을 이 탭의 sessionStorage에 계정별로 둡니다. 로그인하러 화면을 옮겨도 남습니다.
// 저장 형태: { value, base: 작성 당시 서버 값(JSON 문자열) 또는 null, send: '' | 'sending' | 'unknown' }
const PREFIX = 'hb-admin-draft:'

const defaultStorage = () => (typeof window === 'undefined' ? null : window.sessionStorage)
const keyOf = (owner, formId) => `${PREFIX}${owner}:${formId}`

// 지금 화면의 입력 형태(template)와 같은 모양인지 봅니다. 목록은 첫 항목을 기준으로 합니다.
export function hasSameShape(value, template) {
  if (Array.isArray(template)) {
    return Array.isArray(value) && value.length > 0 && value.every(item => hasSameShape(item, template[0]))
  }
  if (template && typeof template === 'object') {
    return !!value && typeof value === 'object' && !Array.isArray(value)
      && Object.keys(template).every(key => hasSameShape(value[key], template[key]))
  }
  return typeof value === typeof template
}

function parseEntry(raw) {
  try {
    const entry = JSON.parse(raw)
    const isEntry = !!entry && typeof entry === 'object' && 'value' in entry
      && (entry.base === null || typeof entry.base === 'string') && typeof entry.send === 'string'
    return isEntry ? entry : null
  } catch {
    return null
  }
}

// 모양이 다른 낡은 초안은 버려 화면이 깨지지 않게 합니다.
// template이 함수면 값이 맞는지 직접 판단합니다(빈 목록도 되는 폼).
export function readDraft(owner, formId, template, storage = defaultStorage()) {
  if (!owner) return null
  try {
    const raw = storage.getItem(keyOf(owner, formId))
    if (raw === null) return null
    const entry = parseEntry(raw)
    const isValid = typeof template === 'function' ? template : value => hasSameShape(value, template)
    if (entry && isValid(entry.value)) return entry
    storage.removeItem(keyOf(owner, formId))
  } catch {
    // 저장 공간을 못 쓰면 초안이 없는 것으로 봅니다.
  }
  return null
}

export function writeDraft(owner, formId, entry, storage = defaultStorage()) {
  if (!owner) return
  try {
    storage.setItem(keyOf(owner, formId), JSON.stringify(entry))
  } catch {
    // 저장 공간을 못 쓰면 화면에 쓴 글은 그대로 두고 초안만 남기지 않습니다.
  }
}

export function hasDraft(owner, formId, storage = defaultStorage()) {
  try {
    return storage.getItem(keyOf(owner, formId)) !== null
  } catch {
    return false
  }
}

export function removeDraft(owner, formId, storage = defaultStorage()) {
  try {
    storage?.removeItem(keyOf(owner, formId))
  } catch {
    // 저장 공간을 못 쓰면 지울 초안도 없습니다.
  }
}

const draftKeys = storage => Object.keys(storage ?? {}).filter(key => key.startsWith(PREFIX))

// owner가 없으면(로그인 전) 이 탭의 모든 초안을 봅니다.
export function listDrafts(owner, storage = defaultStorage()) {
  const prefix = owner ? `${PREFIX}${owner}:` : PREFIX
  try {
    return draftKeys(storage)
      .filter(key => key.startsWith(prefix))
      .flatMap(key => {
        const entry = parseEntry(storage.getItem(key))
        const rest = key.slice(PREFIX.length)
        return entry ? [{ formId: rest.slice(rest.indexOf(':') + 1), send: entry.send }] : []
      })
  } catch {
    return []
  }
}

export function clearDrafts(storage = defaultStorage()) {
  try {
    draftKeys(storage).forEach(key => storage.removeItem(key))
  } catch {
    // 저장 공간을 못 쓰면 지울 초안도 없습니다.
  }
}

const DRAFT_PAGES = {
  'inquiry-answer': id => ({ path: `/inquiries/${id}`, label: `문의 ${id} 답변` }),
  'suspension-process': id => ({ path: `/privacy-requests/${id}`, label: `처리 정지 요청 ${id} 안내` }),
  'legal-new': () => ({ path: '/legal-documents/new', label: '약관 새 버전' }),
  'reference-new': () => ({ path: '/reference-values/new', label: '기준값 등록' }),
  'policy-documents': id => ({ path: `/policies/${id}/documents`, label: `정책 ${id} 서류` }),
  'policy-steps': id => ({ path: `/policies/${id}/application-steps`, label: `정책 ${id} 신청 절차` }),
}

// 초안을 이어 쓸 화면. 모르는 초안이면 null.
export function draftPage(formId) {
  const [kind, id] = formId.split(':')
  return Object.hasOwn(DRAFT_PAGES, kind) ? DRAFT_PAGES[kind](encodeURIComponent(id ?? '')) : null
}

// 로그인하고 처음 도착한 화면을 잡습니다. '/'는 곧바로 다른 화면으로 넘어가므로 도착으로 보지 않습니다.
export function findArrival(owner, pathname, storage) {
  if (pathname === '/') return null
  const pages = listDrafts(owner, storage)
    .filter(draft => draft.send !== 'unknown')
    .map(draft => draftPage(draft.formId))
    .filter(page => page && page.path !== pathname)
  return { pathname, pages }
}
