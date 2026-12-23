import { CircleCheck, Copy } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CardContent, CardHeader } from '@/components/ui/card'
import type { Confirmation } from '@/lib/bookings'
import { SlotSummary } from './SlotSummary'

type Props = Confirmation & { timeZone: string; onNew: () => void }

export function BookingConfirmation({ booking, managementUrl, timeZone, onNew }: Props) {
  const [feedback, setFeedback] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(managementUrl)
      setFeedback('Ссылка скопирована')
    } catch {
      setFeedback('Выделите ссылку и скопируйте её вручную.')
    }
  }

  return (
    <>
      <CardHeader className="border-b">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <CircleCheck className="shrink-0 text-primary" aria-hidden="true" />
          Встреча забронирована
        </h2>
        <SlotSummary eventType={booking.eventType} slot={booking} timeZone={timeZone} />
        <p className="font-medium wrap-anywhere">{booking.guestName}</p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-3 rounded-xl bg-primary/5 p-4">
          <h3 className="font-medium">Персональная ссылка для управления встречей</h3>
          <p>Сохраните ссылку. В письме её не будет.</p>
          <a className="block text-sm wrap-anywhere text-primary underline" href={managementUrl}
            rel="noreferrer" aria-label="Открыть встречу">{managementUrl}</a>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={copy}>
              <Copy aria-hidden="true" />
              Копировать
            </Button>
            <p role="status" className="text-sm">{feedback}</p>
          </div>
        </div>
        {!booking.guestEmail && <p>Почта не указана. Уведомлений не будет.</p>}
        <Button onClick={onNew}>Новая запись</Button>
      </CardContent>
    </>
  )
}
