import { useEffect, useState } from 'react'
import { api, ApiError } from './api'

export function useApi<T>(path: string) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ path: string; attempt: number; data?: T; errorCode?: string }>()

  useEffect(() => {
    const controller = new AbortController()
    api<T>(path, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ path, attempt, data })
      },
      (error: unknown) => {
        const errorCode = error instanceof ApiError ? error.code : 'REQUEST_FAILED'
        if (!controller.signal.aborted) setResult({ path, attempt, errorCode })
      },
    )
    return () => controller.abort()
  }, [path, attempt])

  const current = result?.path === path && result.attempt === attempt ? result : undefined
  return {
    data: current?.data,
    failed: current?.errorCode !== undefined,
    errorCode: current?.errorCode,
    reload: () => setAttempt((value) => value + 1),
  }
}
