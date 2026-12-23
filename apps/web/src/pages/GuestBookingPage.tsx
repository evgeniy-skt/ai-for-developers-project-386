import { useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { Booking } from '@/lib/bookings'
import { useApi } from '@/lib/use-api'
import { BookingCard } from './booking/BookingCard'

export function GuestBookingPage() {
  const { hash } = useLocation()
  const authorization = /^#[\w-]{43}$/.test(hash) ? `Bearer ${hash.slice(1)}` : undefined
  const booking = useApi<Booking>('/guest/booking', authorization)

  return (
    <main className="min-h-svh bg-primary/5 px-4 py-6 sm:py-10">
      <Card className="mx-auto max-w-3xl gap-5 p-2 py-6">
        {booking.errorCode === 'NOT_FOUND' ? (
          <CardContent><h1 className="text-xl font-semibold">Встреча не найдена</h1></CardContent>
        ) : booking.failed ? (
          <CardContent role="alert" className="space-y-3">
            <p>Не удалось загрузить встречу.</p>
            <Button onClick={booking.reload}>Повторить загрузку</Button>
          </CardContent>
        ) : booking.data ? (
          <BookingCard booking={booking.data} timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone} />
        ) : <CardContent role="status">Загружаем встречу…</CardContent>}
      </Card>
    </main>
  )
}
