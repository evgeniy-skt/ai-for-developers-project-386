import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { BookingPage } from '../BookingPage'

afterEach(() => {
  vi.unstubAllGlobals()
  cleanup()
})

const serverNow = '2026-01-11T21:00:00.000Z'
const eventType = {
  id: crypto.randomUUID(), name: 'Знакомство', description: '', version: 1, durationMinutes: 45,
}
const catalog = { serverNow, data: { items: [eventType] } }
const grid = {
  ownerTimeZone: 'Europe/Moscow',
  windowStartDate: '2026-01-12',
  windowEndDate: '2026-01-25',
  minNoticeMinutes: 0,
  eventType,
}

async function chooseType() {
  const user = userEvent.setup()
  render(<MemoryRouter><BookingPage /></MemoryRouter>)
  await user.click(await screen.findByRole('button', { name: /Знакомство/ }))
  await user.click(screen.getByRole('button', { name: 'Выбрать время' }))
  return user
}

it('retries a failed grid read and lets the guest leave an empty window', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json(catalog))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ serverNow, data: { ...grid, slots: [] } }))
    .mockResolvedValueOnce(Response.json(catalog)))
  const user = await chooseType()
  await user.click(await screen.findByRole('button', { name: 'Повторить загрузку' }))
  expect(await screen.findByText('На ближайшие 14 дней свободного времени нет')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Выбрать другой тип встречи' }))
  expect(await screen.findByRole('button', { name: /Знакомство/ })).toBeInTheDocument()
})

it('refreshes the catalog when a type is archived before the grid opens', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json(catalog))
    .mockResolvedValueOnce(Response.json({ serverNow, error: { code: 'EVENT_TYPE_ARCHIVED' } }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ serverNow, data: { items: [] } })))
  await chooseType()
  expect(await screen.findByText('Запись пока недоступна')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Знакомство/ })).not.toBeInTheDocument()
})

it('keeps both ends of a 15-date guest window and follows the viewed starts across zones', async () => {
  const slots = [
    { startAt: '2026-01-11T21:30:00.000Z', endAt: '2026-01-11T22:15:00.000Z' },
    { startAt: '2026-01-25T20:15:00.000Z', endAt: '2026-01-25T21:00:00.000Z' },
  ]
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json(catalog))
    .mockResolvedValueOnce(Response.json({ serverNow, data: { ...grid, slots } })))
  const user = await chooseType()
  const zone = await screen.findByLabelText('Часовой пояс')
  const days = within(screen.getByRole('group', { name: 'Дата' }))
  await user.selectOptions(zone, 'Europe/Moscow')
  expect(days.getAllByRole('button')).toHaveLength(14)
  expect(screen.getByRole('button', { name: '00:30' })).toBeInTheDocument()
  await user.click(days.getByRole('button', { name: /25 января/ }))
  expect(screen.getByRole('button', { name: '23:15' })).toBeInTheDocument()
  await user.selectOptions(zone, 'UTC')
  expect(days.getAllByRole('button')).toHaveLength(15)
  expect(screen.getByRole('button', { name: '20:15' })).toBeInTheDocument()
  await user.click(days.getByRole('button', { name: /11 января/ }))
  await user.click(screen.getByRole('button', { name: '21:30' }))
  await user.selectOptions(zone, 'Europe/Moscow')
  expect(days.getByRole('button', { name: /12 января/ })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: '00:30' })).toHaveAttribute('aria-pressed', 'true')
})

it('distinguishes two real starts in the repeated guest hour and shows the offset change during a call', async () => {
  const slots = [
    { startAt: '2026-10-25T00:30:00.000Z', endAt: '2026-10-25T01:15:00.000Z' },
    { startAt: '2026-10-25T01:30:00.000Z', endAt: '2026-10-25T02:15:00.000Z' },
  ]
  const now = '2026-10-24T21:00:00.000Z'
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json({ ...catalog, serverNow: now }))
    .mockResolvedValueOnce(Response.json({
      serverNow: now,
      data: { ...grid, windowStartDate: '2026-10-25', windowEndDate: '2026-11-07', slots },
    })))
  const user = await chooseType()
  await user.selectOptions(await screen.findByLabelText('Часовой пояс'), 'Europe/Berlin')
  expect(screen.getByRole('button', { name: '02:30 UTC+01:00' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '02:30 UTC+02:00' }))
  expect(screen.getByText(/02:30 UTC\+02:00–02:15 UTC\+01:00/)).toBeInTheDocument()
})
