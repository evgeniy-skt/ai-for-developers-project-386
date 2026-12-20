export const tabs = ['Предстоящие', 'Прошедшие', 'Отменённые'] as const
export type Tab = (typeof tabs)[number]

const guests = [
  { name: 'Анна Волкова', email: 'anna@example.com', phone: '+1 202 555 0102' },
  { name: 'Михаил Левин', email: 'm.levin@example.com', phone: '' },
  { name: 'Софья Орлова', email: '', phone: '+1 202 555 0113' },
  { name: 'Алексей Смирнов', email: '', phone: '' },
  { name: 'Дарья Ким', email: 'd.kim@example.com', phone: '+1 202 555 0144' },
  { name: 'Виктор Нестеров', email: 'viktor@example.com', phone: '' },
]

const types = [
  { title: 'Консультация', description: 'Обсудим ваш проект и выберем следующие шаги.' },
  { title: 'Знакомство', description: 'Короткий звонок, чтобы понять задачу.' },
  { title: 'Разбор портфолио', description: 'Разберём две работы и обсудим подачу.', archived: true },
  { title: 'Повторная встреча', description: '' },
]

// A fixed Moscow week lets every layout show the same meeting crossing its end time.
export function moment(day: number, time: string) {
  return Date.parse(`2026-12-${day}T${time}:00+03:00`)
}

function booking(day: number, at: string, minutes: number, guest: number, type: number, cancelledAt?: number) {
  const start = moment(day, at)
  return {
    id: `${start}-${guest}`,
    start,
    end: start + minutes * 60_000,
    guest: guests[guest],
    type: types[type],
    cancelledAt,
  }
}

const bookings = [
  booking(17, '13:00', 45, 1, 0),
  booking(18, '11:30', 30, 2, 1),
  booking(18, '15:00', 45, 0, 0, moment(17, '16:20')),
  booking(20, '23:45', 45, 3, 0),
  booking(21, '09:00', 30, 5, 1),
  booking(21, '10:00', 45, 0, 0),
  booking(21, '11:00', 30, 1, 1),
  booking(21, '12:00', 60, 2, 2),
  booking(21, '14:30', 30, 3, 3),
  booking(21, '16:00', 45, 4, 0, moment(21, '09:10')),
  booking(22, '09:30', 30, 4, 1),
  booking(22, '10:00', 45, 5, 0),
  booking(22, '15:30', 30, 0, 3),
  booking(23, '10:00', 45, 3, 0, moment(18, '11:35')),
  booking(23, '12:00', 45, 4, 0),
  booking(23, '14:30', 30, 5, 3),
  booking(24, '11:00', 30, 2, 1),
  booking(24, '14:00', 45, 1, 0),
  booking(25, '09:00', 30, 0, 3),
  booking(25, '11:30', 45, 3, 0),
]

export type Meeting = (typeof bookings)[number]

export interface ViewProps {
  meetings: Meeting[]
  now: number
  open: (meeting: Meeting) => void
}

export function meetingsFor(tab: Tab, now: number) {
  if (tab === 'Отменённые') {
    return bookings.filter((m) => m.cancelledAt && m.cancelledAt <= now)
      .sort((a, b) => b.cancelledAt! - a.cancelledAt!)
  }

  const confirmed = bookings.filter((m) => !m.cancelledAt || m.cancelledAt > now)
    .map((m) => ({ ...m, cancelledAt: undefined }))
  return tab === 'Предстоящие'
    ? confirmed.filter((m) => m.end > now).sort((a, b) => a.start - b.start)
    : confirmed.filter((m) => m.end <= now).sort((a, b) => b.end - a.end)
}

const zone = 'Europe/Moscow'
const clock = new Intl.DateTimeFormat('ru', { timeZone: zone, hour: '2-digit', minute: '2-digit' })
const date = new Intl.DateTimeFormat('ru', { timeZone: zone, day: 'numeric', month: 'long' })
const weekday = new Intl.DateTimeFormat('ru', { timeZone: zone, weekday: 'long' })

export const time = clock.format
export const day = date.format
export const shortDay = new Intl.DateTimeFormat('ru', { timeZone: zone, day: 'numeric', month: 'short' }).format
export const duration = (m: Meeting) => (m.end - m.start) / 60_000
export function interval(m: Meeting) {
  if (day(m.start) !== day(m.end)) return `${shortDay(m.start)} ${time(m.start)} – ${shortDay(m.end)} ${time(m.end)}`
  return `${time(m.start)}–${time(m.end)}`
}
export const ongoing = (m: Meeting, now: number) => !m.cancelledAt && m.start <= now && now < m.end

export function heading(at: number) {
  const relative = day(at) === '21 декабря' ? 'Сегодня' : day(at) === '22 декабря' ? 'Завтра' : ''
  return `${relative && `${relative}, `}${day(at)} · ${weekday.format(at)}`
}
