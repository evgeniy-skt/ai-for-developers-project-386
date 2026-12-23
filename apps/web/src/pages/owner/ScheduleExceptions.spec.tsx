import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { OwnerSchedulePage } from '../OwnerSchedulePage'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  cleanup()
})

const serverNow = '2026-01-31T22:00:00.000Z'
const settings = {
  version: 1,
  timeZone: 'Europe/Moscow',
  minNoticeMinutes: 60,
  week: [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({ dayOfWeek, intervals: [] })),
}
const first = { date: '2026-02-01', intervals: [] }
const last = { date: '2026-02-28', intervals: [] }
const march = { date: '2026-03-01', intervals: [{ start: '11:00', end: '12:00' }] }

it('keeps the affected dates and draft visible while retrying a failed month refresh after a conflict', async () => {
  vi.setSystemTime(new Date(serverNow))
  const user = userEvent.setup()
  const current = { ...settings, version: 2, exceptions: [{ date: first.date, intervals: march.intervals }] }
  let failed = false
  let stale = false
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (init?.method === 'PATCH') {
      stale = true
      return Response.json({ serverNow, error: { code: 'VERSION_CONFLICT', current } }, { status: 409 })
    }
    if (stale && !failed) {
      failed = true
      throw new Error('Offline')
    }
    const data = stale
      ? { ...current, exceptions: [...current.exceptions, last] }
      : { ...settings, exceptions: path.endsWith('2026-02') ? [first] : [] }
    return Response.json({ serverNow, data })
  })
  render(<MemoryRouter><OwnerSchedulePage /></MemoryRouter>)
  await user.click(await screen.findByRole('button', { name: /Удалить исключение 1 февраля/ }))
  const save = screen.getByRole('button', { name: 'Сохранить расписание' })
  await user.click(save)
  await screen.findByText('Сейчас: 11:00–12:00')
  expect(save).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Повторить загрузку' }))
  await screen.findByRole('group', { name: /28 февраля/ })
  expect(screen.getByText('Ваш черновик')).toBeInTheDocument()
  expect(save).toBeDisabled()
})

it('reopens the month with invalid hours and marks the affected exception', async () => {
  vi.setSystemTime(new Date(serverNow))
  const user = userEvent.setup()
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (init?.method === 'PATCH') {
      return Response.json({
        serverNow,
        error: { code: 'VALIDATION_ERROR', fields: { 'upsertExceptions.0.intervals.0': 'INVALID_VALUE' } },
      }, { status: 422 })
    }
    const exceptions = path.endsWith('2026-02') ? [first, last] : path.endsWith('2026-03') ? [march] : []
    return Response.json({ serverNow, data: { ...settings, exceptions } })
  })
  render(<MemoryRouter><OwnerSchedulePage /></MemoryRouter>)
  const day = within(await screen.findByRole('group', { name: /28 февраля/ }))
  await user.click(day.getByRole('button', { name: 'Добавить интервал' }))
  fireEvent.change(day.getByLabelText('Начало 1'), { target: { value: '12:30' } })
  fireEvent.change(day.getByLabelText('Конец 1'), { target: { value: '12:00' } })
  fireEvent.change(screen.getByLabelText('Месяц исключений'), { target: { value: '2026-03' } })
  await screen.findByRole('group', { name: /1 марта/ })
  await user.click(screen.getByRole('button', { name: 'Сохранить расписание' }))
  const invalid = within(await screen.findByRole('group', { name: /28 февраля/ }))
  expect(invalid.getByText('Начало должно быть раньше конца.')).toBeInTheDocument()
  expect(invalid.getByLabelText('Начало 1')).toHaveValue('12:30')
})

it('opens the owner’s local month and sends only edits across months in one save', async () => {
  vi.setSystemTime(new Date(serverNow))
  const user = userEvent.setup()
  let saved: { upsertExceptions: unknown[]; deleteDates: string[]; minNoticeMinutes: number } | undefined
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (init?.method === 'PATCH') {
      const { upsertExceptions, deleteDates, minNoticeMinutes } = JSON.parse(String(init.body))
      saved = { upsertExceptions, deleteDates, minNoticeMinutes }
      return Response.json({ serverNow, data: { ...settings, ...saved, version: 2 } })
    }
    const exceptions = path.endsWith('2026-02') ? [first, last] : path.endsWith('2026-03') ? [march] : []
    return Response.json({ serverNow, data: { ...settings, exceptions } })
  })
  render(<MemoryRouter><OwnerSchedulePage /></MemoryRouter>)
  await user.click(await screen.findByRole('button', { name: /Удалить исключение 1 февраля/ }))
  const month = screen.getByLabelText('Месяц исключений')
  expect(month).toHaveValue('2026-02')
  fireEvent.change(screen.getByLabelText(/Минимальное время/), { target: { value: '90' } })
  fireEvent.change(month, { target: { value: '2026-03' } })
  const day = within(await screen.findByRole('group', { name: /1 марта/ }))
  expect(screen.queryByRole('group', { name: /28 февраля/ })).not.toBeInTheDocument()
  fireEvent.change(day.getByLabelText('Начало 1'), { target: { value: '10:10' } })
  fireEvent.change(screen.getByLabelText('Месяц исключений'), { target: { value: '2026-02' } })
  await screen.findByRole('group', { name: /28 февраля/ })
  expect(screen.queryByRole('group', { name: /1 февраля/ })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Сохранить расписание' }))
  await screen.findByText('Расписание сохранено.')
  expect(saved?.minNoticeMinutes).toBe(90)
  expect(saved?.deleteDates).toEqual([first.date])
  expect(saved?.upsertExceptions).toEqual([{ date: march.date, intervals: [{ start: '10:10', end: '12:00' }] }])
})
