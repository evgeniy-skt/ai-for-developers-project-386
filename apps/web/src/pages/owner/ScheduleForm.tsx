import { Field } from '@base-ui/react/field'
import { Fieldset } from '@base-ui/react/fieldset'
import { Form } from '@base-ui/react/form'
import { Temporal } from '@js-temporal/polyfill'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { api, ApiError, change, serverNow } from '@/lib/api'
import { useApi } from '@/lib/use-api'
import { DayIntervals, type Interval } from './DayIntervals'
import { ScheduleExceptions, type ScheduleException } from './ScheduleExceptions'

export type Schedule = {
  version: number
  timeZone: string
  minNoticeMinutes: number
  week: { dayOfWeek: number; intervals: Interval[] }[]
  exceptions: ScheduleException[]
}

type Saved = Omit<Schedule, 'exceptions'> & { upsertExceptions: ScheduleException[]; deleteDates: string[] }

const days = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье']
const zones = ['UTC', ...Intl.supportedValuesOf('timeZone')]
const control = 'w-full rounded-lg border bg-background p-3 outline-none focus:border-ring focus:ring-3 focus:ring-ring/30 aria-invalid:border-destructive'

function formValues({ version, timeZone, minNoticeMinutes, week, exceptions }: Schedule) {
  return { version, timeZone, minNoticeMinutes: String(minNoticeMinutes), week, exceptions }
}

function exceptionChanges(original: ScheduleException[], exceptions: ScheduleException[]) {
  const previous = new Map(original.map((item) => [item.date, item.intervals]))
  const upsertExceptions = exceptions.filter(({ date, intervals }) => {
    const before = previous.get(date)
    previous.delete(date)
    return !before || before.length !== intervals.length ||
      before.some(({ start, end }, i) => intervals[i].start !== start || intervals[i].end !== end)
  })
  return { upsertExceptions, deleteDates: [...previous.keys()] }
}

type ScheduleDraft = ReturnType<typeof formValues> & ReturnType<typeof exceptionChanges>

function hours(intervals: Interval[]) {
  return intervals.map(({ start, end }) => `${start}–${end}`).join(', ') || 'Выходной'
}

function Draft({ values, current }: { values: ScheduleDraft; current: ScheduleException[] }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [values])
  const changes = [
    ...values.upsertExceptions.map(({ date, intervals }) => ({ date, label: hours(intervals) })),
    ...values.deleteDates.map((date) => ({ date, label: 'Удалить исключение' })),
  ]

  return (
    <aside aria-labelledby="schedule-draft" className="lg:sticky lg:top-4 lg:max-h-[calc(100svh-2rem)] lg:overflow-auto">
      <Card className="bg-secondary">
        <CardHeader>
          <h2 id="schedule-draft" ref={heading} tabIndex={-1} className="text-xl font-semibold">Ваш черновик</h2>
          <p role="alert">
            В другой вкладке изменили расписание. Перенесите нужные правки в актуальную форму и сохраните её.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <dl className="space-y-2">
            <div>
              <dt className="font-medium">Часовой пояс</dt>
              <dd className="break-all">{values.timeZone}</dd>
            </div>
            <div>
              <dt className="font-medium">Минимум до записи</dt>
              <dd>{values.minNoticeMinutes} мин</dd>
            </div>
          </dl>
          {changes.length > 0 && (
            <dl className="space-y-2 border-t pt-3">
              {changes.map(({ date, label }) => {
                const latest = current.find((item) => item.date === date)
                return (
                  <div key={date}>
                    <dt className="font-medium">{Temporal.PlainDate.from(date).toLocaleString('ru', { dateStyle: 'long' })}</dt>
                    <dd>{label}</dd>
                    <dd className="text-muted-foreground">Сейчас: {latest ? hours(latest.intervals) : 'по расписанию недели'}</dd>
                  </div>
                )
              })}
            </dl>
          )}
          <dl className="space-y-2 border-t pt-3">
            {values.week.map(({ dayOfWeek, intervals }) => (
              <div key={dayOfWeek}>
                <dt className="font-medium">{days[dayOfWeek - 1]}</dt>
                <dd className="tabular-nums">
                  {hours(intervals)}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </aside>
  )
}

function fetchMonth(month: string) {
  return api<Schedule>(`/owner/schedule?month=${month}`)
}

async function freshExceptions(month: string, current: Schedule, draft?: ScheduleDraft, conflict?: Schedule) {
  if (!draft) return current.exceptions
  // The conflict response covers edited dates, but may omit other dates in the visible month.
  if (conflict?.version === current.version) {
    return current.exceptions.concat(conflict.exceptions.filter((item) => !item.date.startsWith(month)))
  }
  const dates = [...draft.deleteDates, ...draft.upsertExceptions.map((item) => item.date)]
  const months = new Set(dates.map((date) => date.slice(0, 7)))
  months.delete(month)
  const other = await Promise.all([...months].map(fetchMonth))
  if (other.some((item) => item.version !== current.version)) throw new Error('VERSION_CONFLICT')
  return current.exceptions.concat(other.flatMap((item) => item.exceptions))
}

type Status = 'idle' | 'saving' | 'saved' | 'failed' | 'unknown' | 'loading' | 'loadFailed' | 'conflictFailed'

export default function ScheduleEditor() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const schedule = useApi<Schedule>(`/owner/schedule?month=${month}`)
  if (schedule.failed) {
    return (
      <div role="alert" className="space-y-3">
        <p>Не удалось загрузить расписание.</p>
        <Button onClick={schedule.reload}>Повторить загрузку</Button>
      </div>
    )
  }
  if (!schedule.data) return <p role="status">Загружаем расписание…</p>
  const ownerMonth = Temporal.Instant.fromEpochMilliseconds(serverNow().getTime())
    .toZonedDateTimeISO(schedule.data.timeZone).toPlainDate().toPlainYearMonth().toString()
  if (ownerMonth !== month) setMonth(ownerMonth)
  return <ScheduleForm initial={schedule.data} initialMonth={month} />
}

function ScheduleForm({ initial, initialMonth }: { initial: Schedule; initialMonth: string }) {
  const [values, setValues] = useState(() => formValues(initial))
  const [original, setOriginal] = useState(values)
  const [month, setMonth] = useState(initialMonth)
  const [draft, setDraft] = useState<ScheduleDraft>()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<Status>('idle')
  const disabled = status === 'saving' || status === 'unknown' || status === 'loading' || status === 'conflictFailed'
  const changes = exceptionChanges(original.exceptions, values.exceptions)
  const edited = values.timeZone !== original.timeZone || values.minNoticeMinutes !== original.minNoticeMinutes ||
    values.week !== original.week || changes.upsertExceptions.length > 0 || changes.deleteDates.length > 0
  const canSave = !disabled && (!draft || edited)

  function showConflict(current: Schedule, pending?: ScheduleDraft) {
    const fresh = formValues(current)
    setDraft(pending)
    setOriginal(fresh)
    setValues(fresh)
    setErrors({})
  }

  async function loadMonth(next: string, conflict?: Schedule) {
    setStatus('loading')
    const pending = edited ? { ...values, ...changes } : draft
    try {
      const current = await fetchMonth(next)
      if (current.version !== values.version) {
        const exceptions = await freshExceptions(next, current, pending, conflict)
        showConflict({ ...current, exceptions }, pending)
      } else {
        const known = new Set(original.exceptions.map((item) => item.date))
        const added = current.exceptions.filter((item) => !known.has(item.date))
        setOriginal({ ...original, exceptions: [...original.exceptions, ...added] })
        setValues({ ...values, exceptions: [...values.exceptions, ...added] })
      }
      setMonth(next)
      setStatus('idle')
    } catch {
      if (conflict) showConflict(conflict, pending)
      setStatus(conflict || status === 'conflictFailed' ? 'conflictFailed' : 'loadFailed')
    }
  }

  function edit(fields: Partial<typeof values>, path: string) {
    setStatus('idle')
    setValues({ ...values, ...fields })
    setErrors(Object.fromEntries(Object.entries(errors).filter(([field]) => !field.startsWith(path))))
  }

  async function submit() {
    if (!canSave) return
    setStatus('saving')
    setErrors({})
    try {
      const { exceptions, ...fields } = values
      const saved = await change<Saved>('/owner/schedule', 'PATCH', {
        ...fields,
        minNoticeMinutes: values.minNoticeMinutes ? Number(values.minNoticeMinutes) : null,
        ...changes,
      })
      const normalized = new Map(saved.upsertExceptions.map((item) => [item.date, item]))
      const updated = exceptions.map((item) => normalized.get(item.date) ?? item)
      const fresh = formValues({ ...saved, exceptions: updated })
      setOriginal(fresh)
      setValues(fresh)
      setDraft(undefined)
      setStatus('saved')
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VERSION_CONFLICT' && error.current) {
        await loadMonth(month, error.current as Schedule)
      } else if (error instanceof ApiError && error.code === 'VALIDATION_ERROR') {
        const fields: Record<string, string> = {}
        let invalidMonth: string | undefined
        for (const [path, reason] of Object.entries(error.fields)) {
          const [, index, field] = /^upsertExceptions\.(\d+)\.(.+)$/.exec(path) ?? []
          const item = changes.upsertExceptions[Number(index)]
          if (item) {
            invalidMonth ??= item.date.slice(0, 7)
            fields[`exceptions.${item.date}.${field}`] = reason
          } else {
            fields[path] = reason
          }
        }
        if (invalidMonth) setMonth(invalidMonth)
        if (fields.timeZone) fields.timeZone = 'Укажите существующий часовой пояс, например Europe/Moscow.'
        if (fields.minNoticeMinutes) fields.minNoticeMinutes = 'Укажите целое число от 0 до 10080 минут.'
        setErrors(fields)
        setStatus('failed')
      } else {
        setStatus(error instanceof ApiError && error.code === 'ATTEMPT_EXPIRED' ? 'failed' : 'unknown')
      }
    }
  }

  return (
    <Form
      errors={errors}
      onFormSubmit={submit}
      className={draft ? 'grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]' : undefined}
    >
      {draft && <Draft values={draft} current={original.exceptions} />}
      <Card className="py-6">
        <CardHeader>
          <h2 className="text-xl font-semibold">{draft ? 'Актуальное расписание' : 'Рабочая неделя'}</h2>
          <p>Правила действуют для новых записей. Время назначенных встреч сохранится.</p>
        </CardHeader>
        <CardContent>
          <Fieldset.Root disabled={disabled} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field.Root name="timeZone" className="space-y-2">
                <Field.Label className="block font-medium">Часовой пояс</Field.Label>
                <Field.Control
                  className={control}
                  list="owner-zones"
                  value={values.timeZone}
                  onValueChange={(timeZone) => edit({ timeZone }, 'timeZone')}
                  aria-required
                />
                <datalist id="owner-zones">
                  {zones.map((zone) => <option key={zone} value={zone} />)}
                </datalist>
                <Field.Error role="alert" className="text-destructive" />
              </Field.Root>
              <Field.Root name="minNoticeMinutes" className="space-y-2">
                <Field.Label className="block font-medium">Минимальное время до записи в минутах</Field.Label>
                <Field.Control
                  className={control}
                  type="number"
                  step="any"
                  value={values.minNoticeMinutes}
                  onValueChange={(minNoticeMinutes) => edit({ minNoticeMinutes }, 'minNoticeMinutes')}
                  aria-required
                />
                <Field.Error role="alert" className="text-destructive" />
              </Field.Root>
            </div>
            <p>
              Для перерыва добавьте второй интервал. Для выходного удалите все интервалы дня.
              Работу через полночь разделите на два дня, например 22:00–24:00 и 00:00–02:00.
            </p>
            <div className="divide-y border-t">
              {values.week.map((day, index) => (
                <DayIntervals
                  key={day.dayOfWeek}
                  label={days[day.dayOfWeek - 1]}
                  name={`week.${index}.intervals`}
                  errors={errors}
                  intervals={day.intervals}
                  onChange={(intervals) => edit({
                    week: values.week.map((item) => item === day ? { ...day, intervals } : item),
                  }, `week.${index}.intervals`)}
                />
              ))}
            </div>
            {status !== 'conflictFailed' && (
              <ScheduleExceptions
                key={month}
                month={month}
                onMonthChange={loadMonth}
                exceptions={values.exceptions}
                errors={errors}
                onChange={(exceptions, date) => edit({ exceptions }, `exceptions.${date}`)}
              />
            )}
            {status === 'loading' && <p role="status">Загружаем исключения…</p>}
            {status === 'loadFailed' && <p role="alert">Не удалось загрузить исключения. Выберите месяц ещё раз.</p>}
          </Fieldset.Root>
          {status === 'conflictFailed' && (
            <div role="alert" className="space-y-3">
              <p>Не удалось загрузить все исключения месяца. Повторите загрузку перед редактированием.</p>
              <Button type="button" onClick={() => loadMonth(month)}>Повторить загрузку</Button>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex-wrap gap-3">
          <Button type="submit" size="lg" disabled={!canSave}>
            {status === 'saving' ? 'Сохраняем…' : 'Сохранить расписание'}
          </Button>
          {draft && !edited && (
            <Button type="button" variant="outline" disabled={disabled} onClick={() => setDraft(undefined)}>
              Оставить актуальное расписание
            </Button>
          )}
          {status === 'saved' && <p role="status">Расписание сохранено.</p>}
          {status === 'failed' && <p role="alert">Расписание не сохранено. Проверьте поля и повторите попытку.</p>}
          {status === 'unknown' && <p role="alert">Ответ не получен. Проверьте расписание после обновления страницы.</p>}
        </CardFooter>
      </Card>
    </Form>
  )
}
