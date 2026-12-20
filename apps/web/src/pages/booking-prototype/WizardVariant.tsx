import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  CircleAlert,
  Clock3,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  dates,
  eventTypes,
  formatDate,
  type BookingVariantProps,
} from '@/pages/booking-prototype/bookingPrototypeData'

const steps = [
  { key: 'event', label: 'Тип встречи' },
  { key: 'slot', label: 'Дата и время' },
  { key: 'details', label: 'Контакты' },
]

export function WizardVariant({
  state,
  actions,
  selectedEventType,
  selectedDate,
  availableTimes,
  formatTime,
}: BookingVariantProps) {
  if (state.status === 'confirmed' && state.time && selectedEventType) {
    return (
      <Card className="mx-auto max-w-2xl py-0 text-center">
        <CardHeader className="justify-items-center gap-4 px-6 pt-10">
          <span className="rounded-full bg-emerald-100 p-4 text-emerald-700">
            <CalendarCheck2 className="size-8" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <CardTitle className="text-2xl">Встреча забронирована</CardTitle>
            <CardDescription>
              Запись подтверждена. Сохраните дату и время встречи.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 px-6 pb-10">
          <dl className="grid gap-4 rounded-xl bg-muted/60 p-5 text-left sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Встреча</dt>
              <dd className="mt-1 font-medium">{selectedEventType.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Длительность</dt>
              <dd className="mt-1 font-medium">
                {selectedEventType.durationMinutes} минут
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Дата и время</dt>
              <dd className="mt-1 font-medium">
                {formatDate(selectedDate)}, {formatTime(state.time)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Часовой пояс</dt>
              <dd className="mt-1 font-medium">{state.timeZone}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Имя гостя</dt>
              <dd className="mt-1 font-medium">{state.guestName}</dd>
            </div>
          </dl>
          <Button type="button" size="lg" onClick={actions.reset}>
            <RotateCcw data-icon="inline-start" aria-hidden="true" />
            Новая запись
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (state.status === 'conflict' && state.conflictedTime) {
    return (
      <Card className="mx-auto max-w-2xl border-destructive/30 py-0">
        <CardHeader className="justify-items-center gap-4 px-6 pt-10 text-center">
          <span className="rounded-full bg-destructive/10 p-4 text-destructive">
            <CircleAlert className="size-8" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <CardTitle className="text-2xl">Это время уже занято</CardTitle>
            <CardDescription className="max-w-lg leading-6">
              Другой гость забронировал это время: {formatDate(selectedDate)},{' '}
              {formatTime(state.conflictedTime)}. Ваша запись не создана.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 px-6 pb-10 text-center">
          <p className="rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
            Календарь уже обновлён. Выберите другой слот — контакты и тип встречи
            сохранятся.
          </p>
          <Button type="button" size="lg" onClick={actions.chooseAnotherTime}>
            Показать свободное время
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </CardContent>
      </Card>
    )
  }

  const noSlots = state.step === 'slot' && selectedEventType &&
    dates.every((date) => availableTimes(date.id).length === 0)

  return (
    <div className="mx-auto max-w-3xl">
      <ol className="mb-6 grid grid-cols-3 gap-2" aria-label="Шаги бронирования">
        {steps.map((step, index) => {
          const activeIndex = steps.findIndex((item) => item.key === state.step)
          const isActive = step.key === state.step
          const isComplete = index < activeIndex
          return (
            <li
              key={step.key}
              aria-current={isActive ? 'step' : undefined}
              className={`rounded-lg border px-2 py-3 text-center text-xs sm:text-sm ${
                isActive
                  ? 'border-primary bg-primary/10 font-medium text-primary'
                  : isComplete
                    ? 'border-primary/20 bg-primary/5 text-primary'
                    : 'bg-background text-muted-foreground'
              }`}
            >
              {index + 1}. {step.label}
            </li>
          )
        })}
      </ol>

      <Card className="py-0">
        {state.step === 'event' && (
          <>
            <CardHeader className="border-b px-6 py-6">
              <CardTitle className="text-xl">Что хотите обсудить?</CardTitle>
              <CardDescription>Выберите один тип встречи.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 px-6 py-6">
              <div className="grid gap-3">
                {eventTypes.map((eventType) => (
                  <button
                    key={eventType.id}
                    type="button"
                    aria-pressed={state.eventTypeId === eventType.id}
                    onClick={() => actions.selectEvent(eventType.id)}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      state.eventTypeId === eventType.id
                        ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                        : 'bg-background hover:bg-muted/50'
                    }`}
                  >
                    <span className="flex items-start justify-between gap-4">
                      <span>
                        <span className="block font-medium">{eventType.name}</span>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          {eventType.description}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                        {eventType.durationMinutes} мин
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="lg"
                  disabled={!state.eventTypeId}
                  onClick={() => actions.goToStep('slot')}
                >
                  Выбрать время
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Button>
              </div>
            </CardContent>
          </>
        )}

        {noSlots && selectedEventType && (
          <CardContent className="space-y-5 px-6 py-10 text-center">
            <p className="text-muted-foreground">{selectedEventType.name} · {selectedEventType.durationMinutes} мин</p>
            <h2 className="text-xl font-semibold" role="status">
              На ближайшие 14 дней свободного времени нет
            </h2>
            <Button type="button" onClick={() => actions.goToStep('event')}>
              Выбрать другой тип встречи
            </Button>
          </CardContent>
        )}

        {state.step === 'slot' && selectedEventType && !noSlots && (
          <>
            <CardHeader className="border-b px-6 py-6">
              <CardTitle className="text-xl">Когда вам удобно?</CardTitle>
              <CardDescription>
                {selectedEventType.name} · {selectedEventType.durationMinutes} минут
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 px-6 py-6">
              <div className="grid grid-cols-5 gap-2">
                {dates.map((date) => (
                  <button
                    key={date.id}
                    type="button"
                    aria-pressed={state.dateId === date.id}
                    onClick={() => actions.selectDate(date.id)}
                    className={`rounded-xl border px-1 py-3 text-center ${
                      state.dateId === date.id
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'bg-background hover:bg-muted'
                    }`}
                  >
                    <span className="block text-xs opacity-75">{date.weekday}</span>
                    <span className="mt-1 block text-lg font-semibold">{date.day}</span>
                  </button>
                ))}
              </div>
              <div>
                <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <Clock3 className="size-4 text-primary" aria-hidden="true" />
                  Свободное время
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {availableTimes(state.dateId).map((time) => (
                    <Button
                      key={time}
                      type="button"
                      variant={state.time === time ? 'default' : 'outline'}
                      className="h-11"
                      onClick={() => actions.selectTime(time)}
                    >
                      {formatTime(time)}
                    </Button>
                  ))}
                </div>
                {!availableTimes(state.dateId).length && (
                  <p>На эту дату свободного времени нет. Выберите другой день.</p>
                )}
              </div>
              <label className="block text-sm">
                <span className="mb-2 block font-medium">Часовой пояс</span>
                <select
                  value={state.timeZone}
                  onChange={(event) => actions.setTimeZone(event.target.value)}
                  className="h-10 w-full rounded-lg border bg-background px-3"
                >
                  <option value="Europe/Moscow">Москва (UTC+3)</option>
                  <option value="Europe/Berlin">Берлин (UTC+1)</option>
                  <option value="Asia/Yekaterinburg">Екатеринбург (UTC+5)</option>
                </select>
              </label>
              <div className="flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => actions.goToStep('event')}
                >
                  <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                  Назад
                </Button>
                <Button
                  type="button"
                  size="lg"
                  disabled={!state.time}
                  onClick={() => actions.goToStep('details')}
                >
                  Ввести контакты
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Button>
              </div>
            </CardContent>
          </>
        )}

        {state.step === 'details' && selectedEventType && state.time && (
          <>
            <CardHeader className="border-b px-6 py-6">
              <CardTitle className="text-xl">Как к вам обращаться?</CardTitle>
              <CardDescription>
                {formatDate(selectedDate)}, {formatTime(state.time)} ·{' '}
                {state.timeZone} · {selectedEventType.name} · {selectedEventType.durationMinutes} мин
              </CardDescription>
            </CardHeader>
            <CardContent className="px-6 py-6">
              <form
                className="space-y-5"
                onSubmit={(event) => {
                  event.preventDefault()
                  actions.submit()
                }}
              >
                <label className="block text-sm">
                  <span className="mb-2 block font-medium">Имя *</span>
                  <input
                    required
                    maxLength={100}
                    autoComplete="name"
                    value={state.guestName}
                    onChange={(event) =>
                      actions.updateGuest('guestName', event.target.value)
                    }
                    placeholder="Анна"
                    className="h-11 w-full rounded-lg border bg-background px-3 outline-none focus:border-ring focus:ring-3 focus:ring-ring/30"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-2 block font-medium">Почта</span>
                  <input
                    type="email"
                    maxLength={254}
                    autoComplete="email"
                    value={state.guestEmail}
                    onChange={(event) =>
                      actions.updateGuest('guestEmail', event.target.value)
                    }
                    placeholder="anna@example.com"
                    className="h-11 w-full rounded-lg border bg-background px-3 outline-none focus:border-ring focus:ring-3 focus:ring-ring/30"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-2 block font-medium">Телефон</span>
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={state.guestPhone}
                    onChange={(event) =>
                      actions.updateGuest('guestPhone', event.target.value)
                    }
                    placeholder="+7 999 123-45-67"
                    className="h-11 w-full rounded-lg border bg-background px-3 outline-none focus:border-ring focus:ring-3 focus:ring-ring/30"
                  />
                </label>
                <p className="text-xs text-muted-foreground">
                  Почту и телефон можно не указывать.
                </p>
                <div className="flex items-center justify-between gap-3 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => actions.goToStep('slot')}
                  >
                    <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                    Назад
                  </Button>
                  <Button type="submit" size="lg" disabled={!state.guestName.trim()}>
                    Подтвердить запись
                    <ArrowRight data-icon="inline-end" aria-hidden="true" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  )
}
