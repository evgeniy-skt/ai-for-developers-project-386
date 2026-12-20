export type BookingStep = 'event' | 'slot' | 'details' | 'result'
export type BookingStatus = 'idle' | 'confirmed' | 'conflict'
export type SubmissionOutcome = 'success' | 'conflict'
export type GuestField = 'guestName' | 'guestEmail' | 'guestPhone'

export interface EventType {
  id: string
  name: string
  description: string
  durationMinutes: number
}

export interface DateOption {
  id: string
  weekday: string
  day: string
  month: string
}

export interface BookingPrototypeState {
  step: BookingStep
  eventTypeId: string | null
  dateId: string
  time: string | null
  timeZone: string
  guestName: string
  guestEmail: string
  guestPhone: string
  status: BookingStatus
  conflictedTime: string | null
  busy: { dateId: string; start: number; end: number }[]
  submissionOutcome: SubmissionOutcome
  bookingId: string | null
  lastAction: string
}

export interface BookingPrototypeActions {
  selectEvent: (id: string) => void
  selectDate: (id: string) => void
  selectTime: (time: string) => void
  setTimeZone: (timeZone: string) => void
  updateGuest: (field: GuestField, value: string) => void
  goToStep: (step: BookingStep) => void
  submit: () => void
  chooseAnotherTime: () => void
  reset: () => void
  setSubmissionOutcome: (outcome: SubmissionOutcome) => void
}

export interface BookingVariantProps {
  state: BookingPrototypeState
  actions: BookingPrototypeActions
  selectedEventType: EventType | null
  selectedDate: DateOption
  availableTimes: (dateId: string) => string[]
  formatTime: (time: string) => string
}

export const eventTypes: EventType[] = [
  {
    id: 'intro',
    name: 'Знакомство',
    description: 'Коротко обсудим задачу и следующие шаги.',
    durationMinutes: 30,
  },
  {
    id: 'consultation',
    name: 'Консультация',
    description: 'Разберём вопрос подробно и составим план.',
    durationMinutes: 60,
  },
  {
    id: 'review',
    name: 'Разбор проекта',
    description: 'Посмотрим материалы и найдём варианты решения.',
    durationMinutes: 90,
  },
]

export const dates: DateOption[] = [
  { id: '2026-12-21', weekday: 'Пн', day: '21', month: 'декабря' },
  { id: '2026-12-22', weekday: 'Вт', day: '22', month: 'декабря' },
  { id: '2026-12-23', weekday: 'Ср', day: '23', month: 'декабря' },
  { id: '2026-12-24', weekday: 'Чт', day: '24', month: 'декабря' },
  { id: '2026-12-25', weekday: 'Пт', day: '25', month: 'декабря' },
]

export const times = ['09:00', '09:30', '10:30', '12:00', '14:30', '16:00']

export function interval(dateId: string, time: string, durationMinutes: number) {
  const [hours, minutes] = time.split(':').map(Number)
  const start = hours * 60 + minutes
  return { dateId, start, end: start + durationMinutes }
}

const zoneOffsets: Record<string, number> = {
  'Europe/Moscow': 3,
  'Europe/Berlin': 1,
  'Asia/Yekaterinburg': 5,
}

export function formatTimeInZone(time: string, timeZone: string) {
  const [hours, minutes] = time.split(':').map(Number)
  const shiftedHours = (hours + zoneOffsets[timeZone] - zoneOffsets['Europe/Moscow'] + 24) % 24
  return `${String(shiftedHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function formatDate(date: DateOption) {
  return `${date.weekday}, ${date.day} ${date.month}`
}
