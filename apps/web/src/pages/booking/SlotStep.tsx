import { ArrowLeft, ArrowRight, Clock3 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { serverNow } from '@/lib/api'
import { guestDays, localSlot, type SlotGrid, type SlotSelection } from '@/lib/slots'
import { useApi } from '@/lib/use-api'
import { SlotSummary } from './SlotSummary'

const zones = ['UTC', ...Intl.supportedValuesOf('timeZone')]

type Props = {
  timeZone: string
  onTimeZoneChange: (timeZone: string) => void
  onBack: () => void
  onChoose: (selection: SlotSelection) => void
}

type StepProps = Props & { eventTypeId: string; onUnavailable: () => void }

export default function SlotStep({ eventTypeId, onUnavailable, ...props }: StepProps) {
  const grid = useApi<SlotGrid>(`/slots?eventTypeId=${eventTypeId}`)
  useEffect(() => {
    if (grid.errorCode === 'EVENT_TYPE_ARCHIVED' || grid.errorCode === 'NOT_FOUND') onUnavailable()
  }, [grid.errorCode, onUnavailable])
  if (!grid.data) {
    return (
      <CardContent className="space-y-4">
        {grid.failed ? (
          <div role="alert" className="space-y-3">
            <p>Не удалось загрузить свободное время.</p>
            <Button onClick={grid.reload}>Повторить загрузку</Button>
          </div>
        ) : <p role="status">Загружаем свободное время…</p>}
        <Button variant="ghost" onClick={props.onBack}>Назад</Button>
      </CardContent>
    )
  }
  return <SlotPicker grid={grid.data} {...props} />
}

function useAvailableSlots(local: ReturnType<typeof localSlot>[], minNoticeMinutes: number) {
  const [now, setNow] = useState(() => serverNow().getTime())
  const notice = minNoticeMinutes * 60_000
  const slots = local.filter(({ slot }) => Date.parse(slot.startAt) >= now + notice)
  const first = slots[0]?.slot.startAt
  useEffect(() => {
    if (!first) return
    const update = () => setNow(serverNow().getTime())
    // At exactly the minimum notice the first start is still valid.
    const delay = Date.parse(first) - notice - serverNow().getTime() + 1
    const timer = window.setTimeout(update, delay)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [first, notice, now])
  return slots
}

function SlotPicker({ grid, timeZone, onTimeZoneChange, onBack, onChoose }: Props & { grid: SlotGrid }) {
  const [date, setDate] = useState<string>()
  const [startAt, setStartAt] = useState<string>()
  const days = useMemo(() => guestDays(grid, timeZone), [grid, timeZone])
  const local = useMemo(() => grid.slots.map((slot) => localSlot(slot, timeZone)), [grid, timeZone])
  const slots = useAvailableSlots(local, grid.minNoticeMinutes)
  if (!slots.length) {
    return (
      <CardContent className="space-y-5 py-4 text-center">
        <p className="wrap-anywhere text-muted-foreground">
          {grid.eventType.name} · {grid.eventType.durationMinutes} мин
        </p>
        <h2 className="text-xl font-semibold" role="status">На ближайшие 14 дней свободного времени нет</h2>
        <Button onClick={onBack}>Выбрать другой тип встречи</Button>
      </CardContent>
    )
  }
  const selected = slots.find(({ slot }) => slot.startAt === startAt)
  const currentDate = selected?.date ?? date ?? local[0]?.date
  const times = slots.filter((slot) => slot.date === currentDate)
  return (
    <>
      <CardHeader className="border-b">
        <h2 className="text-xl font-semibold">Когда вам удобно?</h2>
        <CardDescription className="wrap-anywhere">
          {grid.eventType.name} · {grid.eventType.durationMinutes} мин
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div role="group" aria-label="Дата" className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {days.map((day) => (
            <Button
              key={day.id}
              aria-label={day.label}
              aria-pressed={currentDate === day.id}
              onClick={() => {
                if (day.id !== currentDate) setStartAt(undefined)
                setDate(day.id)
              }}
              variant={currentDate === day.id ? 'default' : 'outline'}
              className="h-auto flex-col gap-1 rounded-xl px-1 py-3"
            >
              <span className="text-xs opacity-75">{day.weekday}</span>
              <span className="font-semibold tabular-nums sm:text-lg">{day.day}</span>
            </Button>
          ))}
        </div>
        <div>
          <h3 className="mb-3 flex items-center gap-2 font-medium">
            <Clock3 className="size-4 text-primary" aria-hidden="true" />
            Свободное время
          </h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {times.map(({ slot, time, offset }) => (
              <Button
                key={slot.startAt}
                aria-pressed={startAt === slot.startAt}
                onClick={() => setStartAt(slot.startAt)}
                variant={startAt === slot.startAt ? 'default' : 'outline'}
                className="h-11 flex-col gap-0 tabular-nums"
              >
                {time}{' '}
                {times.some((other) => other.time === time && other.offset !== offset) && (
                  <span className="text-xs">UTC{offset}</span>
                )}
              </Button>
            ))}
          </div>
          {!times.length && <p role="status">На эту дату свободного времени нет. Выберите другой день.</p>}
        </div>
        <label className="block">
          <span className="mb-2 block font-medium">Часовой пояс</span>
          <select
            value={timeZone}
            onChange={(event) => {
              const zone = event.target.value
              const anchor = selected ?? times[0]
              setDate(anchor ? localSlot(anchor.slot, zone).date : undefined)
              onTimeZoneChange(zone)
            }}
            className="h-10 w-full rounded-lg border bg-background px-3"
          >
            {!zones.includes(timeZone) && <option>{timeZone}</option>}
            {zones.map((zone) => <option key={zone}>{zone}</option>)}
          </select>
        </label>
        {selected && <SlotSummary eventType={grid.eventType} slot={selected.slot} timeZone={timeZone} />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Назад
          </Button>
          <Button
            size="lg"
            disabled={!selected}
            onClick={() => selected && onChoose({ eventType: grid.eventType, slot: selected.slot })}
          >
            Ввести контакты
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      </CardContent>
    </>
  )
}
