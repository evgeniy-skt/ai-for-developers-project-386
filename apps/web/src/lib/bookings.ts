import { change } from './api'
import type { Slot, SlotSelection } from './slots'

export type GuestDetails = {
  guestName: string
  guestEmail: string
  guestPhone: string
}

export type Booking = Slot & {
  id: string
  version: number
  eventTypeId: string
  eventType: { name: string; description: string; archivedAt: string | null }
  guestName: string
  guestEmail: string | null
  guestPhone: string | null
  status: 'confirmed' | 'cancelled'
  ownerTimeZone: string
  allowedActions: ('editGuest' | 'cancel' | 'reschedule')[]
}

export type Confirmation = { booking: Booking; managementUrl: string }

export function guestErrors(fields: Record<string, string>) {
  const errors: Partial<GuestDetails> = {}
  if (fields.guestName) errors.guestName = 'Введите имя в одну строку, от 1 до 100 символов.'
  if (fields.guestEmail) errors.guestEmail = 'Введите адрес почты длиной до 254 символов.'
  if (fields.guestPhone) errors.guestPhone = 'Введите международный номер с + и кодом страны.'
  return errors
}

export function book({ eventType, slot }: SlotSelection, details: GuestDetails) {
  return change<Confirmation>('/bookings', 'POST', {
    eventTypeId: eventType.id,
    eventTypeVersion: eventType.version,
    ...slot,
    ...details,
  })
}
