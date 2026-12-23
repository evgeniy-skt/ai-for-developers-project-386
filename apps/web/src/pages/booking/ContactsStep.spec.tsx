import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { BookingPage } from '../BookingPage'

afterEach(() => {
  vi.unstubAllGlobals()
  cleanup()
})

const serverNow = '2026-01-12T06:00:00.000Z'
const eventType = {
  id: crypto.randomUUID(), name: 'Знакомство', description: '', version: 1, durationMinutes: 60,
}
const grid = {
  eventType, ownerTimeZone: 'Europe/Moscow', minNoticeMinutes: 60,
  windowStartDate: '2026-01-12', windowEndDate: '2026-01-25',
  slots: [{ startAt: '2026-01-12T07:30:00.000Z', endAt: '2026-01-12T08:30:00.000Z' }],
}

async function openForm(response: Response) {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json({ serverNow, data: { items: [eventType] } }))
    .mockResolvedValueOnce(Response.json({ serverNow, data: grid }))
    .mockResolvedValueOnce(response))
  const user = userEvent.setup()
  render(<MemoryRouter><BookingPage /></MemoryRouter>)
  await user.click(await screen.findByRole('button', { name: /Знакомство/ }))
  await user.click(screen.getByRole('button', { name: 'Выбрать время' }))
  await user.selectOptions(await screen.findByLabelText('Часовой пояс'), 'UTC')
  await user.click(screen.getByRole('button', { name: '07:30' }))
  await user.click(screen.getByRole('button', { name: 'Ввести контакты' }))
  return user
}

it('marks every rejected guest field and preserves the input for correction', async () => {
  const fields = { guestName: 'INVALID_VALUE', guestEmail: 'INVALID_EMAIL', guestPhone: 'INVALID_PHONE' }
  const user = await openForm(Response.json({
    serverNow, error: { code: 'VALIDATION_ERROR', fields },
  }, { status: 422 }))
  const name = screen.getByLabelText('Имя')
  const email = screen.getByLabelText(/Почта/)
  const phone = screen.getByLabelText(/Телефон/)
  await user.type(email, 'test')
  await user.type(phone, '12')
  const submit = screen.getByRole('button', { name: 'Подтвердить запись' })
  await user.click(submit)
  expect(screen.queryAllByRole('alert')).toHaveLength(3)
  expect(name).toHaveAccessibleDescription(/от 1 до 100/)
  expect(email).toHaveAccessibleDescription(/254/)
  expect(phone).toHaveAccessibleDescription(/международный/)
  expect(email).toHaveValue('test')
  expect(phone).toHaveValue('12')
  expect(submit).toBeEnabled()
})

it('distinguishes a lost race from an unknown result and shows the original time', async () => {
  const user = await openForm(Response.json({
    serverNow, error: { code: 'SLOT_TAKEN' },
  }, { status: 409 }))
  await user.type(screen.getByLabelText('Имя'), 'Тест')
  await user.click(screen.getByRole('button', { name: 'Подтвердить запись' }))
  expect(screen.getByRole('alert')).toHaveTextContent(/Это время уже занято.*Запись не создана/)
  expect(screen.getByText(/12 января.*07:30–08:30.*UTC/)).toBeInTheDocument()
})
