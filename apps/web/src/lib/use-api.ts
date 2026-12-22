import { useEffect, useState } from 'react'
import { api } from './api'

export function useApi<T>(path: string) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ path: string; attempt: number; data?: T; failed: boolean }>()

  useEffect(() => {
    const controller = new AbortController()
    api<T>(path, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ path, attempt, data, failed: false })
      },
      () => {
        if (!controller.signal.aborted) setResult({ path, attempt, failed: true })
      },
    )
    return () => controller.abort()
  }, [path, attempt])

  const current = result?.path === path && result.attempt === attempt ? result : undefined
  return {
    data: current?.data,
    failed: current?.failed ?? false,
    reload: () => setAttempt((value) => value + 1),
  }
}
