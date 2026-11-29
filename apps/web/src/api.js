export async function request(path, { method = 'GET', body, token, key, signal } = {}) {
  const headers = new Headers()
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (key) headers.set('Idempotency-Key', key)
  let response
  try {
    response = await fetch(`/api${path}`, {
      method, headers, signal, body: body === undefined ? undefined : JSON.stringify(body)
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Could not reach SecureFlow. Check your connection and try again.', { cause: error })
  }
  if (response.status === 204) return
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    const message = data?.error?.message ?? `SecureFlow returned an unexpected response (${response.status}).`
    const details = data?.error?.details?.map(entry => `${entry.field}: ${entry.message}`)
    throw Object.assign(new Error([message, ...(details ?? [])].join(' ')), { code: data?.error?.code })
  }
  return data
}

export const money = cents => new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(cents / 100)
