import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { OwnerSchedulePage } from '../OwnerSchedulePage'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  cleanup()
})

it('explains invalid settings and hours next to the affected fields and keeps the edits', async () => {
  const user = userEvent.setup()
  const week = [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
    dayOfWeek,
    intervals: dayOfWeek <= 5 ? [{ start: '09:00', end: '18:00' }] : [],
  }))
  const schedule = { version: 1, timeZone: 'Europe/Moscow', minNoticeMinutes: 60, week }
  const serverNow = '2026-01-12T06:00:00.000Z'
  vi.setSystemTime(new Date(serverNow))
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json({ serverNow, data: { ...schedule, exceptions: [] } }))
    .mockResolvedValueOnce(Response.json({
      serverNow,
      error: {
        code: 'VALIDATION_ERROR',
        fields: {
          timeZone: 'INVALID_VALUE',
          minNoticeMinutes: 'INVALID_VALUE',
          'week.0.intervals.0.start': 'INVALID_VALUE',
          'week.1.intervals.0': 'INVALID_VALUE',
          'week.2.intervals': 'INVALID_VALUE',
          'week.3.intervals.0.end': 'INVALID_VALUE',
        },
      },
    }, { status: 422 })))
  render(<MemoryRouter><OwnerSchedulePage /></MemoryRouter>)
  const zone = await screen.findByLabelText('Часовой пояс')
  const notice = screen.getByLabelText(/Минимальное время/)
  const monday = within(screen.getByRole('group', { name: 'Понедельник' }))
  const tuesday = within(screen.getByRole('group', { name: 'Вторник' }))
  const wednesday = within(screen.getByRole('group', { name: 'Среда' }))
  const thursday = within(screen.getByRole('group', { name: 'Четверг' }))
  await user.clear(zone)
  await user.type(zone, 'Mars')
  await user.clear(notice)
  await user.type(notice, '10081')
  await user.clear(monday.getByLabelText('Начало 1'))
  await user.type(monday.getByLabelText('Начало 1'), '24:00')
  await user.clear(tuesday.getByLabelText('Конец 1'))
  await user.type(tuesday.getByLabelText('Конец 1'), '09:00')
  await user.click(wednesday.getByRole('button', { name: 'Добавить интервал' }))
  await user.type(wednesday.getByLabelText('Начало 2'), '10:00')
  await user.type(wednesday.getByLabelText('Конец 2'), '11:00')
  await user.clear(thursday.getByLabelText('Конец 1'))
  await user.click(screen.getByRole('button', { name: 'Сохранить расписание' }))
  expect(await screen.findByText(/существующий часовой пояс/)).toBeInTheDocument()
  expect(screen.getByText(/от 0 до 10080/)).toBeInTheDocument()
  expect(monday.getByText(/23:59/)).toBeInTheDocument()
  expect(tuesday.getByText(/раньше/)).toBeInTheDocument()
  expect(wednesday.getByText(/пересекаются/)).toBeInTheDocument()
  expect(thursday.getByText(/24:00/)).toBeInTheDocument()
  expect(monday.getByLabelText('Начало 1')).toHaveValue('24:00')
  expect(zone).toHaveValue('Mars')
  expect(notice).toHaveValue(10081)
})
