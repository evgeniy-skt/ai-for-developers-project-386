import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

describe('App', () => {
  afterEach(() => {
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

  it('opens the booking page by its direct URL', () => {
    window.history.replaceState({}, '', '/booking')
    render(<App />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Бронирование слота',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Страница в разработке')).toBeInTheDocument()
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
})
