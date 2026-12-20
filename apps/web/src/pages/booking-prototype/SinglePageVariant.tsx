import { CalendarCheck2, CircleAlert, Clock3, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  dates,
  eventTypes,
  formatDate,
  type BookingVariantProps,
} from '@/pages/booking-prototype/bookingPrototypeData'

export function SinglePageVariant({
  state,
  actions,
  selectedEventType,
  selectedDate,
  availableTimes,
  formatTime,
}: BookingVariantProps) {
  return (
    <div className="space-y-5">
      {state.status === 'confirmed' && state.time && selectedEventType && (
        <section role="status" className="flex flex-col gap-4 rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CalendarCheck2 className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-semibold">Запись {state.bookingId} подтверждена</h2>
              <p className="mt-1 text-sm">
                {selectedEventType.name}, {formatDate(selectedDate)} в{' '}
                {formatTime(state.time)}. Часовой пояс: {state.timeZone}.
              </p>
            </div>
          </div>
          <Button type="button" variant="outline" onClick={actions.reset}>
            <RotateCcw data-icon="inline-start" aria-hidden="true" />
            Новая запись
          </Button>
        </section>
      )}

      {state.status === 'conflict' && state.conflictedTime && (
        <section role="alert" className="flex flex-col gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CircleAlert
              className="mt-0.5 size-6 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-semibold">{formatDate(selectedDate)}, {formatTime(state.conflictedTime)}: время уже занято</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Запись не создана. Выберите другое время. Введённые данные остались в форме.
              </p>
            </div>
          </div>
          <Button type="button" onClick={actions.chooseAnotherTime}>
            Выбрать другое время
          </Button>
        </section>
      )}

      <div className="grid overflow-hidden rounded-xl border bg-background lg:grid-cols-[230px_minmax(0,1fr)_340px]">
        <section className="border-b p-5 lg:border-r lg:border-b-0">
          <h2 className="font-semibold">1. Тип встречи</h2>
          <p className="mt-1 text-sm text-muted-foreground">Выберите формат.</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
            {eventTypes.map((eventType) => (
              <button
                key={eventType.id}
                type="button"
                disabled={state.status === 'confirmed'}
                aria-pressed={state.eventTypeId === eventType.id}
                onClick={() => actions.selectEvent(eventType.id)}
                className={`rounded-lg border-l-4 px-3 py-3 text-left ${
                  state.eventTypeId === eventType.id
                    ? 'border-l-primary bg-primary/10'
                    : 'border-l-transparent bg-muted/50 hover:bg-muted'
                }`}
              >
                <span className="block text-sm font-medium">{eventType.name}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {eventType.durationMinutes} минут
                </span>
              </button>
            ))}
          </div>
          {selectedEventType && (
            <p className="mt-5 hidden text-sm leading-6 text-muted-foreground lg:block">
              {selectedEventType.description}
            </p>
          )}
        </section>

        <section className="border-b p-5 lg:border-r lg:border-b-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-semibold">2. Дата и время</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Слоты для {formatDate(selectedDate).toLowerCase()}.
              </p>
            </div>
            <select
              aria-label="Часовой пояс"
              value={state.timeZone}
              onChange={(event) => actions.setTimeZone(event.target.value)}
              className="h-9 rounded-lg border bg-background px-2 text-xs"
            >
              <option value="Europe/Moscow">Москва (UTC+3)</option>
              <option value="Europe/Berlin">Берлин (UTC+1)</option>
              <option value="Asia/Yekaterinburg">Екатеринбург (UTC+5)</option>
            </select>
          </div>
          <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
            {dates.map((date) => (
              <button
                key={date.id}
                type="button"
                disabled={state.status === 'confirmed'}
                aria-pressed={state.dateId === date.id}
                onClick={() => actions.selectDate(date.id)}
                className={`min-w-16 rounded-lg border px-2 py-2.5 text-center ${
                  state.dateId === date.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'hover:bg-muted'
                }`}
              >
                <span className="block text-xs opacity-75">{date.weekday}</span>
                <span className="font-semibold">{date.day}</span>
              </button>
            ))}
          </div>
          <div className="mt-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-medium">
              <Clock3 className="size-4 text-primary" aria-hidden="true" />
              Свободное время
            </div>
            {!selectedEventType ? (
              <p>Сначала выберите тип встречи.</p>
            ) : !availableTimes(state.dateId).length && (
              <p>На эту дату свободного времени нет. Выберите другой день.</p>
            )}
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
              {availableTimes(state.dateId).map((time) => (
                <Button
                  key={time}
                  type="button"
                  variant={state.time === time ? 'default' : 'outline'}
                  className="h-10"
                  disabled={state.status === 'confirmed'}
                  onClick={() => actions.selectTime(time)}
                >
                  {formatTime(time)}
                </Button>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-muted/30 p-5">
          <h2 className="font-semibold">3. Контакты и подтверждение</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Проверьте запись перед отправкой.
          </p>
          <div className="mt-5 rounded-lg border bg-background p-3 text-sm">
            <p className="font-medium">{selectedEventType?.name ?? 'Тип не выбран'}</p>
            <p className="mt-1 text-muted-foreground">
              {state.time
                ? `${formatDate(selectedDate)}, ${formatTime(state.time)}`
                : 'Время не выбрано'}
            </p>
          </div>
          <form
            className="mt-5 space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              actions.submit()
            }}
          >
            <fieldset disabled={state.status === 'confirmed'} className="space-y-4">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium">Имя *</span>
                <input
                  required
                  maxLength={100}
                  value={state.guestName}
                  onChange={(event) =>
                    actions.updateGuest('guestName', event.target.value)
                  }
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
                  className="h-10 w-full rounded-lg border bg-background px-3"
                />
              </label>
            </fieldset>
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={
                !selectedEventType ||
                !state.time ||
                !state.guestName.trim() ||
                state.status !== 'idle'
              }
            >
              Подтвердить запись
            </Button>
          </form>
        </section>
      </div>
    </div>
  )
}
