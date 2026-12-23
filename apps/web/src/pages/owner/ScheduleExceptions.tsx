import { Field } from '@base-ui/react/field'
import { Temporal } from '@js-temporal/polyfill'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { DayIntervals, type Interval } from './DayIntervals'

export type ScheduleException = { date: string; intervals: Interval[] }

type Props = {
  month: string
  onMonthChange: (month: string) => void
  exceptions: ScheduleException[]
  errors: Record<string, string>
  onChange: (exceptions: ScheduleException[], date: string) => void
}

export function ScheduleExceptions({ month, onMonthChange, exceptions, errors, onChange }: Props) {
  const [date, setDate] = useState('')
  const days = Temporal.PlainYearMonth.from(month).daysInMonth
  const visible = exceptions.filter((item) => item.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date))
  const duplicate = visible.some((item) => item.date === date)

  function add() {
    onChange([...exceptions, { date, intervals: [] }], date)
    setDate('')
  }

  return (
    <section className="space-y-4 border-t pt-5" aria-labelledby="exceptions">
      <h2 id="exceptions" className="text-xl font-semibold">Исключения</h2>
      <p>
        Новая дата станет выходным. Добавьте интервалы, чтобы заменить обычные часы.
        Удалите исключение, чтобы вернуть расписание недели.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <Field.Root className="space-y-2">
          <Field.Label className="block font-medium">Месяц исключений</Field.Label>
          <Field.Control
            type="month"
            min="0001-01"
            max="9999-12"
            className="rounded-lg border bg-background p-2"
            value={month}
            onValueChange={(value) => {
              if (/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value)) onMonthChange(value)
            }}
          />
        </Field.Root>
        <Field.Root className="space-y-2">
          <Field.Label className="block font-medium">Дата исключения</Field.Label>
          <Field.Control
            type="date"
            className="rounded-lg border bg-background p-2"
            min={`${month}-01`}
            max={`${month}-${days}`}
            value={date}
            onValueChange={setDate}
          />
        </Field.Root>
        <Button type="button" variant="outline" disabled={!date.startsWith(`${month}-`) || duplicate} onClick={add}>
          Добавить исключение
        </Button>
      </div>
      {duplicate && <p role="status">Для этой даты уже есть исключение.</p>}
      {!visible.length && <p className="text-muted-foreground">В этом месяце исключений нет.</p>}
      {visible.map((item) => {
        const label = Temporal.PlainDate.from(item.date).toLocaleString('ru', { dateStyle: 'long' })
        return (
          <div className="border-t" key={item.date}>
            <DayIntervals
              label={label}
              name={`exceptions.${item.date}.intervals`}
              errors={errors}
              intervals={item.intervals}
              onChange={(intervals) => onChange(exceptions.map((day) => day === item ? { ...item, intervals } : day), item.date)}
            />
            <Button
              type="button"
              variant="ghost"
              aria-label={`Удалить исключение ${label}`}
              onClick={() => onChange(exceptions.filter((day) => day !== item), item.date)}
            >
              Удалить исключение
            </Button>
          </div>
        )
      })}
    </section>
  )
}
