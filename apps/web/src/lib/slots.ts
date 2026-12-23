import { Temporal } from '@js-temporal/polyfill'
import type { EventType } from './api'

export type Slot = { startAt: string; endAt: string }
export type SlotSelection = { eventType: EventType; slot: Slot }

export type SlotGrid = {
  eventType: EventType
  ownerTimeZone: string
  windowStartDate: string
  windowEndDate: string
  minNoticeMinutes: number
  slots: Slot[]
}

export function guestDays(grid: SlotGrid, timeZone: string) {
  const first = Temporal.PlainDate.from(grid.windowStartDate)
    .toZonedDateTime(grid.ownerTimeZone).withTimeZone(timeZone).toPlainDate()
  const last = Temporal.PlainDate.from(grid.windowEndDate).add({ days: 1 })
    .toZonedDateTime(grid.ownerTimeZone).subtract({ milliseconds: 1 })
    .withTimeZone(timeZone).toPlainDate()
  const days = []
  for (let date = first; Temporal.PlainDate.compare(date, last) <= 0; date = date.add({ days: 1 })) {
    days.push({
      id: date.toString(),
      label: date.toLocaleString('ru', { day: 'numeric', month: 'long', weekday: 'long' }),
      weekday: date.toLocaleString('ru', { weekday: 'short' }),
      day: date.toLocaleString('ru', { day: '2-digit', month: '2-digit' }),
    })
  }
  return days
}

export function localSlot(slot: Slot, timeZone: string) {
  const start = Temporal.Instant.from(slot.startAt).toZonedDateTimeISO(timeZone)
  return {
    slot,
    date: start.toPlainDate().toString(),
    time: start.toPlainTime().toString({ smallestUnit: 'minute' }),
    offset: start.offset,
  }
}
