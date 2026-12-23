import { CardContent, CardHeader } from '@/components/ui/card'
import type { Booking } from '@/lib/bookings'
import { SlotSummary } from './SlotSummary'

export function BookingCard({ booking, timeZone }: { booking: Booking; timeZone: string }) {
  return (
    <>
      <CardHeader className="border-b">
        <h1 className="text-2xl font-semibold">
          {booking.status === 'cancelled' ? 'Встреча отменена' : 'Ваша встреча'}
        </h1>
        <SlotSummary slot={booking} eventType={booking.eventType} timeZone={timeZone} />
        {booking.eventType.archivedAt && <p>Тип в архиве</p>}
        {booking.eventType.description && (
          <p className="whitespace-pre-wrap text-muted-foreground wrap-anywhere">{booking.eventType.description}</p>
        )}
      </CardHeader>
      <CardContent className="space-y-2 wrap-anywhere">
        <h2 className="font-semibold">Данные гостя</h2>
        <p>{booking.guestName}</p>
        {booking.guestEmail && <p>{booking.guestEmail}</p>}
        {booking.guestPhone && <p>{booking.guestPhone}</p>}
        {!booking.guestEmail && !booking.guestPhone && <p>Контакты не указаны</p>}
      </CardContent>
    </>
  )
}
