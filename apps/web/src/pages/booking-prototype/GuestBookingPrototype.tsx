import { useState } from 'react'
import { PrototypeSwitcher } from '@/components/PrototypeSwitcher'
import { Button } from '@/components/ui/button'
import { usePrototypeVariant } from '@/components/usePrototypeVariant'
import { CalendarPanelVariant } from '@/pages/booking-prototype/CalendarPanelVariant'
import { SinglePageVariant } from '@/pages/booking-prototype/SinglePageVariant'
import { WizardVariant } from '@/pages/booking-prototype/WizardVariant'
import {
  dates,
  eventTypes,
  formatTimeInZone,
  interval,
  times,
  type BookingPrototypeState,
  type GuestField,
  type SubmissionOutcome,
} from '@/pages/booking-prototype/bookingPrototypeData'

// Three variants of the guest booking flow on /booking, switched with ?variant=.
export function GuestBookingPrototype() {
  const { current, currentIndex, showVariant } = usePrototypeVariant()
  const [emptyEventId, setEmptyEventId] = useState<string | null>(null)
  const [state, setState] = useState<BookingPrototypeState>({
    step: 'event',
    eventTypeId: null,
    dateId: dates[0].id,
    time: null,
    timeZone: 'Europe/Moscow',
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    status: 'idle',
    conflictedTime: null,
    busy: [],
    submissionOutcome: 'success',
    bookingId: null,
    lastAction: 'Прототип открыт',
  })

  const selectedEventType =
    eventTypes.find((eventType) => eventType.id === state.eventTypeId) ?? null
  const selectedDate = dates.find((date) => date.id === state.dateId) ?? dates[0]
  const availableTimes = (dateId: string) =>
    times.filter((time) => {
      if (!selectedEventType || selectedEventType.id === emptyEventId) return false
      const slot = interval(dateId, time, selectedEventType.durationMinutes)
      return !state.busy.some(
        (busy) => busy.dateId === dateId && slot.start < busy.end && busy.start < slot.end,
      )
    })
  const formatTime = (time: string) => formatTimeInZone(time, state.timeZone)

  const actions = {
    selectEvent: (id: string) => {
      setState((currentState) => ({
        ...currentState,
        eventTypeId: id,
        step: current.key === 'A' ? 'event' : 'slot',
        time: null,
        conflictedTime: null,
        status: 'idle',
        lastAction: `Выбран тип события ${id}`,
      }))
    },
    selectDate: (id: string) => {
      setState((currentState) => ({
        ...currentState,
        dateId: id,
        step: currentState.eventTypeId ? 'slot' : 'event',
        conflictedTime: null,
        time: null,
        status: 'idle',
        lastAction: `Выбрана дата ${id}; время сброшено`,
      }))
    },
    selectTime: (time: string) => {
      setState((currentState) => ({
        ...currentState,
        time,
        step: current.key === 'A' ? 'slot' : 'details',
        status: 'idle',
        conflictedTime: null,
        lastAction: `Выбран слот ${time} в сетке Europe/Moscow`,
      }))
    },
    setTimeZone: (timeZone: string) => {
      setState((currentState) => ({
        ...currentState,
        timeZone,
        lastAction: `Часовой пояс гостя изменён на ${timeZone}`,
      }))
    },
    updateGuest: (field: GuestField, value: string) => {
      setState((currentState) => ({
        ...currentState,
        [field]: value,
        lastAction: `Изменено поле ${field}`,
      }))
    },
    goToStep: (step: BookingPrototypeState['step']) => {
      setState((currentState) => ({
        ...currentState,
        step,
        lastAction: `Открыт шаг ${step}`,
      }))
    },
    submit: () => {
      if (!selectedEventType || !state.time || !state.guestName.trim()) return
      if (state.status !== 'idle' || !availableTimes(state.dateId).includes(state.time)) return

      if (state.submissionOutcome === 'conflict') {
        const conflictedTime = state.time
        const busy = interval(state.dateId, conflictedTime, selectedEventType.durationMinutes)
        setState((currentState) => ({
          ...currentState,
          step: 'result',
          status: 'conflict',
          conflictedTime,
          time: null,
          busy: [...currentState.busy, busy],
          submissionOutcome: 'success',
          bookingId: null,
          lastAction: `Сервер отклонил слот ${conflictedTime}; слот скрыт из календаря`,
        }))
        return
      }

      setState((currentState) => ({
        ...currentState,
        step: 'result',
        status: 'confirmed',
        conflictedTime: null,
        bookingId: 'proto-1042',
        lastAction: `Сервер подтвердил слот ${currentState.time}; создано бронирование proto-1042`,
      }))
    },
    chooseAnotherTime: () => {
      setState((currentState) => ({
        ...currentState,
        step: 'slot',
        time: null,
        status: 'idle',
        conflictedTime: null,
        lastAction: 'Гость вернулся к обновлённому календарю',
      }))
    },
    reset: () => {
      setEmptyEventId(null)
      setState((currentState) => ({
        step: 'event',
        eventTypeId: null,
        dateId: dates[0].id,
        time: null,
        timeZone: currentState.timeZone,
        guestName: '',
        guestEmail: '',
        guestPhone: '',
        status: 'idle',
        conflictedTime: null,
        busy: [],
        submissionOutcome: currentState.submissionOutcome,
        bookingId: null,
        lastAction: 'Начата новая запись; календарь возвращён к исходному состоянию',
      }))
    },
    setSubmissionOutcome: (submissionOutcome: SubmissionOutcome) => {
      setEmptyEventId(null)
      setState((currentState) => ({
        ...currentState,
        submissionOutcome,
        lastAction: `Следующий ответ сервера: ${submissionOutcome}`,
      }))
    },
  }

  const variantProps = {
    state,
    actions,
    selectedEventType,
    selectedDate,
    availableTimes,
    formatTime,
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-28 sm:px-6 lg:px-8">
      <section
        aria-label="Управление прототипом"
        className="mb-6 flex flex-col gap-3 rounded-xl border border-dashed border-primary/40 bg-primary/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="font-medium">Прототип · Следующая попытка записи</p>
          <p className="text-muted-foreground">
            «Конфликт» займёт выбранное время один раз. После этого можно записаться на другое.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            aria-pressed={!emptyEventId && state.submissionOutcome === 'success'}
            variant={!emptyEventId && state.submissionOutcome === 'success' ? 'default' : 'outline'}
            onClick={() => actions.setSubmissionOutcome('success')}
          >
            Успех
          </Button>
          <Button
            type="button"
            size="sm"
            aria-pressed={state.submissionOutcome === 'conflict'}
            variant={state.submissionOutcome === 'conflict' ? 'destructive' : 'outline'}
            onClick={() => actions.setSubmissionOutcome('conflict')}
          >
            Конфликт
          </Button>
          {current.key === 'A' && state.status !== 'confirmed' && (
            <Button
              type="button"
              size="sm"
              aria-pressed={!!emptyEventId}
              variant={emptyEventId ? 'default' : 'outline'}
              onClick={() => {
                const id = state.eventTypeId ?? eventTypes[0].id
                setEmptyEventId(id)
                setState({
                  ...state,
                  eventTypeId: id,
                  step: 'slot',
                  status: 'idle',
                  time: null,
                  conflictedTime: null,
                  submissionOutcome: 'success',
                  lastAction: 'Для выбранного типа нет свободного времени на 14 дней',
                })
              }}
            >
              Нет мест на 14 дней
            </Button>
          )}
        </div>
      </section>

      <p aria-live="polite" className="sr-only">
        {state.lastAction}
      </p>

      {current.key === 'A' && <WizardVariant {...variantProps} />}
      {current.key === 'B' && <SinglePageVariant {...variantProps} />}
      {current.key === 'C' && <CalendarPanelVariant {...variantProps} />}

      <details className="relative z-40 mt-8 rounded-xl border bg-muted/80 text-xs shadow-lg lg:fixed lg:bottom-4 lg:left-4 lg:mt-0 lg:w-80">
        <summary className="cursor-pointer px-4 py-3 font-medium">
          Состояние прототипа · {current.key}
        </summary>
        <pre className="max-h-72 overflow-auto border-t px-4 py-3 whitespace-pre-wrap">
          {JSON.stringify({ variant: current.key, emptyEventId, ...state }, null, 2)}
        </pre>
      </details>

      <PrototypeSwitcher
        current={current}
        currentIndex={currentIndex}
        showVariant={showVariant}
      />
    </div>
  )
}
