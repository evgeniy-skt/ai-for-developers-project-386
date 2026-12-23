import type { Slot } from '@/lib/slots'

type Props = { eventType: { name: string }; slot: Slot; timeZone: string }

export function SlotSummary({ eventType, slot, timeZone }: Props) {
  const date = new Intl.DateTimeFormat('ru', { dateStyle: 'long', timeZone })
  const time = new Intl.DateTimeFormat('ru', { timeStyle: 'short', timeZone })
  const zone = new Intl.DateTimeFormat('en', { timeZoneName: 'longOffset', timeZone })
  const offset = (value: Date) => zone.formatToParts(value)
    .find((part) => part.type === 'timeZoneName')?.value.replace('GMT', 'UTC')
  const start = new Date(slot.startAt)
  const end = new Date(slot.endAt)
  const durationMinutes = (end.getTime() - start.getTime()) / 60_000
  const startOffset = offset(start)
  const endOffset = offset(end)
  const offsetChanges = startOffset !== endOffset
  const zoneLabel = offsetChanges || timeZone === startOffset ? timeZone : `${timeZone} (${startOffset})`
  const endDay = date.format(start) === date.format(end) ? '' : `${date.format(end)}, `
  const startTime = offsetChanges ? `${time.format(start)} ${startOffset}` : time.format(start)
  const endTime = offsetChanges ? `${time.format(end)} ${endOffset}` : time.format(end)

  return (
    <p className="leading-6 wrap-anywhere">
      {date.format(start)}, {startTime}–{endDay}{endTime} · {zoneLabel} · {eventType.name} · {durationMinutes} мин
    </p>
  )
}
