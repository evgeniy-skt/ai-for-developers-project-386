import { ArrowRight, CalendarCheck2, CircleAlert, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  dates,
  eventTypes,
  formatDate,
  type BookingVariantProps,
} from '@/pages/booking-prototype/bookingPrototypeData'

export function CalendarPanelVariant({
  state,
  actions,
  selectedEventType,
  selectedDate,
  availableTimes,
  formatTime,
}: BookingVariantProps) {
  return (
    <div>
      <section className="mb-5 flex flex-col gap-4 rounded-xl bg-foreground p-5 text-background">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="text-sm text-background/70">Сначала выберите формат</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {eventTypes.map((eventType) => (
                <button
                  key={eventType.id}
                  type="button"
                  disabled={state.status === 'confirmed'}
                  aria-pressed={state.eventTypeId === eventType.id}
                  onClick={() => actions.selectEvent(eventType.id)}
                  className={`rounded-full border px-4 py-2 text-sm ${
                    state.eventTypeId === eventType.id
                      ? 'border-background bg-background text-foreground'
                      : 'border-background/30 hover:bg-background/10'
                  }`}
                >
                  {eventType.name} · {eventType.durationMinutes} мин
                </button>
              ))}
            </div>
          </div>
          <label className="text-sm">
            <span className="mb-1.5 block text-background/70">Часовой пояс</span>
            <select
              value={state.timeZone}
              onChange={(event) => actions.setTimeZone(event.target.value)}
              className="h-9 rounded-lg border border-background/30 bg-background px-3 text-foreground"
            >
              <option value="Europe/Moscow">Москва (UTC+3)</option>
              <option value="Europe/Berlin">Берлин (UTC+1)</option>
              <option value="Asia/Yekaterinburg">Екатеринбург (UTC+5)</option>
            </select>
          </label>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="overflow-hidden rounded-xl border bg-background">
          <div className="border-b px-5 py-4">
            <h2 className="font-semibold">Свободное время на неделе</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {selectedEventType ? 'Нажмите на слот, чтобы открыть данные записи.' : 'Выберите тип встречи, чтобы увидеть свободное время.'}
            </p>
          </div>
          <div className="overflow-x-auto">
            <div className="grid min-w-190 grid-cols-5">
              {dates.map((date) => (
                <div
                  key={date.id}
                  className="border-r last:border-r-0"
                >
                  <div
                    className={`border-b px-3 py-4 text-center ${
                      state.dateId === date.id && state.time
                        ? 'bg-primary/10 text-primary'
                        : 'bg-muted/40'
                    }`}
                  >
                    <p className="text-xs text-muted-foreground">{date.weekday}</p>
                    <p className="mt-1 text-lg font-semibold">{date.day}</p>
                    <p className="text-xs text-muted-foreground">{date.month}</p>
                  </div>
                  <div className="space-y-2 p-3">
                    {selectedEventType && !availableTimes(date.id).length && (
                      <p className="text-center text-sm">Нет мест</p>
                    )}
                    {availableTimes(date.id).map((time) => {
                      const isSelected = state.dateId === date.id && state.time === time
                      return (
                        <button
                          key={time}
                          type="button"
                          aria-pressed={isSelected}
                          disabled={state.status === 'confirmed'}
                          onClick={() => {
                            actions.selectDate(date.id)
                            actions.selectTime(time)
                          }}
                          className={`h-10 w-full rounded-lg border text-sm font-medium ${
                            isSelected
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'bg-background hover:border-primary/50 hover:bg-primary/5'
                          }`}
                        >
                          {formatTime(time)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="h-fit rounded-xl border bg-background p-5 xl:sticky xl:top-5">
          {state.status === 'confirmed' && state.time && selectedEventType ? (
            <div className="space-y-5">
              <span className="inline-flex rounded-full bg-emerald-100 p-3 text-emerald-700">
                <CalendarCheck2 className="size-7" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-xl font-semibold">Готово</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Бронирование {state.bookingId} подтверждено.
                </p>
              </div>
              <dl className="space-y-3 border-t pt-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Встреча</dt>
                  <dd className="mt-1 font-medium">{selectedEventType.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Когда</dt>
                  <dd className="mt-1 font-medium">
                    {formatDate(selectedDate)}, {formatTime(state.time)} · {state.timeZone}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Гость</dt>
                  <dd className="mt-1 font-medium">{state.guestName}</dd>
                </div>
              </dl>
              <Button type="button" className="w-full" onClick={actions.reset}>
                <RotateCcw data-icon="inline-start" aria-hidden="true" />
                Новая запись
              </Button>
            </div>
          ) : state.status === 'conflict' && state.conflictedTime ? (
            <div className="space-y-5">
              <span className="inline-flex rounded-full bg-destructive/10 p-3 text-destructive">
                <CircleAlert className="size-7" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-xl font-semibold">Кто-то успел раньше</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {formatDate(selectedDate)}, {formatTime(state.conflictedTime)}: время уже занято. Запись не создана.
                </p>
              </div>
              <p className="rounded-lg bg-muted p-3 text-sm">
                Выберите другое время в обновлённом календаре. Введённые контакты
                останутся.
              </p>
              <Button type="button" className="w-full" onClick={actions.chooseAnotherTime}>
                Показать свободные слоты
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>
            </div>
          ) : state.time && selectedEventType ? (
            <div>
              <h2 className="text-xl font-semibold">Завершите запись</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {selectedEventType.name}, {formatDate(selectedDate)} в{' '}
                {formatTime(state.time)}
              </p>
              <form
                className="mt-5 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault()
                  actions.submit()
                }}
              >
                <label className="block text-sm">
                  <span className="mb-1.5 block font-medium">Имя *</span>
                  <input
                    required
                    maxLength={100}
                    value={state.guestName}
                    onChange={(event) =>
                      actions.updateGuest('guestName', event.target.value)
                    }
                    placeholder="Анна"
                    className="h-10 w-full rounded-lg border bg-background px-3"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1.5 block font-medium">Почта</span>
                  <input
                    type="email"
                    maxLength={254}
                    value={state.guestEmail}
                    onChange={(event) =>
                      actions.updateGuest('guestEmail', event.target.value)
                    }
                    placeholder="anna@example.com"
                    className="h-10 w-full rounded-lg border bg-background px-3"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1.5 block font-medium">Телефон</span>
                  <input
                    type="tel"
                    value={state.guestPhone}
                    onChange={(event) =>
                      actions.updateGuest('guestPhone', event.target.value)
                    }
                    placeholder="+7 999 123-45-67"
                    className="h-10 w-full rounded-lg border bg-background px-3"
                  />
                </label>
                <Button type="submit" size="lg" className="w-full" disabled={!state.guestName.trim()}>
                  Подтвердить запись
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Button>
              </form>
            </div>
          ) : (
            <div className="py-8 text-center">
              <h2 className="font-semibold">Данные записи</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {selectedEventType
                  ? 'Теперь выберите свободное время в календаре.'
                  : 'Сначала выберите тип встречи, затем свободное время.'}
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
