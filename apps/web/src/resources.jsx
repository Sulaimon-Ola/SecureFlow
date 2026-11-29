import { useEffect, useState } from 'react'
import { request } from './api.js'

export function useResource(path, revision = 0) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    request(path, { signal }).then(
      data => { if (!signal.aborted) setResult({ path, revision, data }) },
      error => { if (!signal.aborted) setResult({ path, revision, error: error.message }) }
    )
    return () => controller.abort()
  }, [path, revision])
  return result?.path === path && result.revision === revision ? result : {}
}

export function Resource({ result, children }) {
  if (result.error) return <p role="alert">{result.error}</p>
  if (result.data === undefined) return <p role="status">Loading…</p>
  return children(result.data)
}
