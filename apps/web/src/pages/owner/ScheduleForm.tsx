import { Field } from '@base-ui/react/field'
import { Fieldset } from '@base-ui/react/fieldset'
import { Form } from '@base-ui/react/form'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { ApiError, change } from '@/lib/api'
import { DayIntervals, type Interval } from './DayIntervals'

export type Schedule = {
  version: number
  timeZone: string
  minNoticeMinutes: number
  week: { dayOfWeek: number; intervals: Interval[] }[]
}

const days = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье']
const zones = ['UTC', ...Intl.supportedValuesOf('timeZone')]
const control = 'w-full rounded-lg border bg-background p-3 outline-none focus:border-ring focus:ring-3 focus:ring-ring/30 aria-invalid:border-destructive'

function formValues({ version, timeZone, minNoticeMinutes, week }: Schedule) {
  return { version, timeZone, minNoticeMinutes: String(minNoticeMinutes), week }
}

function Draft({ values }: { values: ReturnType<typeof formValues> }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [values])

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
          <dl className="space-y-2 border-t pt-3">
            {values.week.map(({ dayOfWeek, intervals }) => (
              <div key={dayOfWeek}>
                <dt className="font-medium">{days[dayOfWeek - 1]}</dt>
                <dd className="tabular-nums">
                  {intervals.map(({ start, end }) => `${start}–${end}`).join(', ') || 'Выходной'}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </aside>
  )
}

export function ScheduleForm({ initial }: { initial: Schedule }) {
  const [values, setValues] = useState(() => formValues(initial))
  const [draft, setDraft] = useState<typeof values>()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed' | 'unknown'>('idle')

  function edit(fields: Partial<typeof values>, path: string) {
    setStatus('idle')
    setValues({ ...values, ...fields })
    setErrors(Object.fromEntries(Object.entries(errors).filter(([field]) => !field.startsWith(path))))
  }

  async function submit() {
    if (status === 'saving' || status === 'unknown') return
    setStatus('saving')
    setErrors({})
    try {
      const saved = await change<Schedule>('/owner/schedule', 'PATCH', {
        ...values,
        minNoticeMinutes: values.minNoticeMinutes ? Number(values.minNoticeMinutes) : null,
        upsertExceptions: [],
        deleteDates: [],
      })
      setValues(formValues(saved))
      setDraft(undefined)
      setStatus('saved')
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VERSION_CONFLICT' && error.current) {
        setDraft(values)
        setValues(formValues(error.current as Schedule))
        setStatus('idle')
      } else if (error instanceof ApiError && error.code === 'VALIDATION_ERROR') {
        const fields = { ...error.fields }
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
      {draft && <Draft values={draft} />}
      <Card className="py-6">
        <CardHeader>
          <h2 className="text-xl font-semibold">{draft ? 'Актуальное расписание' : 'Рабочая неделя'}</h2>
          <p>Правила действуют для новых записей. Время назначенных встреч сохранится.</p>
        </CardHeader>
        <CardContent>
          <Fieldset.Root disabled={status === 'saving' || status === 'unknown'} className="space-y-5">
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
          </Fieldset.Root>
        </CardContent>
        <CardFooter className="flex-wrap gap-3">
          <Button type="submit" size="lg" disabled={status === 'saving' || status === 'unknown'}>
            {status === 'saving' ? 'Сохраняем…' : 'Сохранить расписание'}
          </Button>
          {status === 'saved' && <p role="status">Расписание сохранено.</p>}
          {status === 'failed' && <p role="alert">Расписание не сохранено. Проверьте поля и повторите попытку.</p>}
          {status === 'unknown' && <p role="alert">Ответ не получен. Проверьте расписание после обновления страницы.</p>}
        </CardFooter>
      </Card>
    </Form>
  )
}
