import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

describe('App', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      serverNow: '2026-01-12T06:00:00.000Z',
      data: { items: [] },
    })))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    cleanup()
    window.history.replaceState({}, '', '/')
  })

  it('shows the service information on the home page', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Забронируйте звонок в удобное время',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Выберите свободный слот в календаре — без лишней переписки.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Преимущества' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Как это работает' }),
    ).toBeInTheDocument()
  })

  it('renders booking links without native button warnings', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<App />)

    expect(consoleError).not.toHaveBeenCalled()
  })

  it('opens the booking page from a booking link', async () => {
    const user = userEvent.setup()
    render(<App />)

    const [bookingLink] = screen.getAllByRole('link', {
      name: 'Забронировать слот',
    })
    await user.click(bookingLink)

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Бронирование слота',
      }),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/booking')
  })

  it('opens the catalog by direct URL and explains when booking is unavailable', async () => {
    window.history.replaceState({}, '', '/booking')
    render(<App />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Бронирование слота',
      }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Запись пока недоступна')).toBeInTheDocument()
    expect(screen.getByText(/Все участники видят контакты/)).toBeInTheDocument()
  })

  it('lets the guest retry a failed read and select only one type, including duplicate names', async () => {
    const user = userEvent.setup()
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({
        serverNow: '2026-01-12T06:00:00.000Z',
        data: { items: [
          { id: crypto.randomUUID(), name: 'Знакомство', description: 'Вопросы', version: 1, durationMinutes: 45 },
          { id: crypto.randomUUID(), name: 'Знакомство', description: '', version: 1, durationMinutes: 60 },
        ] },
      }))
    window.history.replaceState({}, '', '/booking')
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Повторить загрузку' }))
    const first = await screen.findByRole('button', { name: /Знакомство.*Вопросы.*45 мин/ })
    const second = screen.getByRole('button', { name: /Знакомство.*60 мин/ })
    await user.click(first)
    expect(first).toHaveAttribute('aria-pressed', 'true')
    await user.click(second)
    expect(first).toHaveAttribute('aria-pressed', 'false')
    expect(second).toHaveAttribute('aria-pressed', 'true')
  })

  it('returns from the booking page to the home page', async () => {
    const user = userEvent.setup()
    window.history.replaceState({}, '', '/booking')
    render(<App />)

    await user.click(
      screen.getByRole('link', { name: 'Вернуться на главную' }),
    )

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Забронируйте звонок в удобное время',
      }),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/')
  })

  it('redirects an unknown URL to the home page', async () => {
    window.history.replaceState({}, '', '/unknown')
    render(<App />)

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Забронируйте звонок в удобное время',
      }),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/')
  })

  it('lets the owner open an empty event type form without signing in', async () => {
    window.history.replaceState({}, '', '/owner/event-types')
    render(<App />)
    expect(await screen.findByRole('spinbutton', { name: /Длительность/ })).toHaveValue(null)
    expect(await screen.findByText(/Создайте первый тип/)).toBeInTheDocument()
  })
})
