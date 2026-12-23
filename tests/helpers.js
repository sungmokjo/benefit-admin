export const json = (status, body) => new Response(body === undefined ? '' : JSON.stringify(body), { status })
export const apiError = (status, code) => json(status, { error: { code, message: code }, traceId: 't' })
export const tokenFor = (subject, role = 'ADMIN', serial = 0) =>
  `h.${Buffer.from(JSON.stringify({ sub: subject, typ: 'access', role, serial })).toString('base64url')}.s`
export const granted = (subject, role) => json(200, { data: { accessToken: tokenFor(subject, role) } })
export const flush = () => new Promise(resolve => setImmediate(resolve))

export function memoryStorage() {
  const storage = {}
  Object.defineProperties(storage, {
    getItem: { value: key => (Object.hasOwn(storage, key) ? storage[key] : null) },
    setItem: { value: (key, value) => { storage[key] = String(value) } },
    removeItem: { value: key => { delete storage[key] } },
  })
  return storage
}
