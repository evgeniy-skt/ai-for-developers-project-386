import { useEffect, useState } from 'react'
import { api, ApiError } from './api'

export function useApi<T>(path: string, authorization?: string) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{
    path: string; authorization?: string; attempt: number; data?: T; errorCode?: string
  }>()

  useEffect(() => {
    const controller = new AbortController()
    const headers = authorization ? { Authorization: authorization } : undefined
    api<T>(path, { signal: controller.signal, headers }).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ path, authorization, attempt, data })
      },
      (error: unknown) => {
        const errorCode = error instanceof ApiError ? error.code : 'REQUEST_FAILED'
        if (!controller.signal.aborted) setResult({ path, authorization, attempt, errorCode })
      },
    )
    return () => controller.abort()
  }, [path, authorization, attempt])

  const current = result?.path === path && result.authorization === authorization && result.attempt === attempt
    ? result : undefined
  return {
    data: current?.data,
    failed: current?.errorCode !== undefined,
    errorCode: current?.errorCode,
    reload: () => setAttempt((value) => value + 1),
  }
}
