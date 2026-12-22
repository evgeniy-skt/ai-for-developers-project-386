import { Field } from '@base-ui/react/field'
import { Fieldset } from '@base-ui/react/fieldset'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export type Interval = { start: string; end: string }

type Props = {
  label: string
  name: string
  errors: Record<string, string>
  intervals: Interval[]
  onChange: (intervals: Interval[]) => void
}

export function DayIntervals({ label, name, errors, intervals, onChange }: Props) {
  function edit(index: number, field: keyof Interval, value: string) {
    onChange(intervals.map((interval, i) => i === index ? { ...interval, [field]: value } : interval))
  }

  return (
    <Fieldset.Root className="grid min-w-0 items-start gap-3 py-4 sm:grid-cols-[8rem_1fr_auto]">
      <Fieldset.Legend className="font-medium sm:pt-2">{label}</Fieldset.Legend>
      <div className="space-y-2">
        {!intervals.length && <p className="text-muted-foreground sm:pt-2">Выходной</p>}
        {intervals.map((interval, index) => {
          const path = `${name}.${index}`
          const startError = errors[`${path}.start`]
          const endError = errors[`${path}.end`]
          const orderError = !startError && !endError && errors[path]
          return (
            <div key={index} className="space-y-1">
              <div className="flex items-center gap-2">
                {(['start', 'end'] as const).map((field) => (
                  <Field.Root
                    key={field}
                    className="flex items-center gap-2"
                    invalid={Boolean(errors[`${path}.${field}`] || orderError || errors[name])}
                  >
                    {field === 'end' && <span aria-hidden="true">–</span>}
                    <Field.Label className="sr-only">
                      {field === 'start' ? 'Начало' : 'Конец'} {index + 1}
                    </Field.Label>
                    <Field.Control
                      className="h-9 w-20 rounded-lg border text-center tabular-nums outline-none focus:border-ring focus:ring-3 focus:ring-ring/30 aria-invalid:border-destructive"
                      placeholder="ЧЧ:ММ"
                      autoComplete="off"
                      value={interval[field]}
                      onValueChange={(value) => edit(index, field, value)}
                      aria-describedby={errors[name] ? name : errors[`${path}.${field}`] || orderError ? path : undefined}
                      aria-required
                    />
                  </Field.Root>
                ))}
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Удалить интервал ${index + 1}`}
                  onClick={() => onChange(intervals.filter((_, i) => i !== index))}
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
              {(startError || endError || orderError) && (
                <div id={path} role="alert" className="text-destructive">
                  {startError && <p>Начало: укажите время от 00:00 до 23:59.</p>}
                  {endError && <p>Конец: укажите время от 00:01 до 24:00.</p>}
                  {orderError && <p>Начало должно быть раньше конца.</p>}
                </div>
              )}
            </div>
          )
        })}
        {errors[name] && (
          <p id={name} role="alert" className="text-destructive">Интервалы пересекаются. Измените границы.</p>
        )}
      </div>
      <Button
        type="button"
        variant="secondary"
        className="justify-self-start"
        onClick={() => onChange([...intervals, { start: '', end: '' }])}
      >
        <Plus data-icon="inline-start" aria-hidden="true" />
        Добавить интервал
      </Button>
    </Fieldset.Root>
  )
}
