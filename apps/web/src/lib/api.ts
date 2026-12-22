export type EventType = {
  id: string
  version: number
  name: string
  description: string
  durationMinutes: number
}

export class ApiError extends Error {
  readonly code: string
  readonly fields: Record<string, string>
  readonly current?: unknown

  constructor(error: { code: string; fields?: Record<string, string>; current?: unknown }) {
    super(error.code)
    this.code = error.code
    this.fields = error.fields ?? {}
    this.current = error.current
  }
}

let serverTime: { timestamp: number; receivedAt: number } | undefined

export function serverNow() {
  if (!serverTime) throw new Error('SERVER_TIME_UNAVAILABLE')
  return new Date(serverTime.timestamp + performance.now() - serverTime.receivedAt)
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1${path}`, init)
  const { data, error, serverNow } = await response.json()
  const timestamp = Date.parse(serverNow)
  if (!Number.isFinite(timestamp)) throw new Error('INVALID_RESPONSE')
  serverTime = { timestamp, receivedAt: performance.now() }
  if (!response.ok) throw new ApiError(error)
  return data
}

export function change<T>(path: string, method: 'POST' | 'PUT' | 'PATCH', values: object) {
  return api<T>(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Operation-Key': crypto.randomUUID(),
    },
    body: JSON.stringify({
      ...values,
      operationId: crypto.randomUUID(),
      firstSentAt: serverNow().toISOString(),
    }),
  })
}
