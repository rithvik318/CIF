import { useState, useEffect, useCallback } from 'react'

// Small data-loading hook: exposes { data, loading, error, refetch }.
// `fn` is an async function returning the data; `deps` re-runs it when they change.
export function useApi(fn, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    Promise.resolve(run())
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [run])

  const refetch = useCallback(() => {
    setLoading(true)
    setError(null)
    return Promise.resolve(run())
      .then(setData)
      .catch(setError)
      .finally(() => setLoading(false))
  }, [run])

  return { data, loading, error, refetch }
}

export default useApi
