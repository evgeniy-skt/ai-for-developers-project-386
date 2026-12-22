import { Field } from '@base-ui/react/field'
import { Form } from '@base-ui/react/form'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ApiError, change, type EventType } from '@/lib/api'

const messages = {
  name: 'Введите название в одну строку, от 1 до 100 символов.',
  description: 'Введите описание до 2000 символов.',
  durationMinutes: 'Укажите целое число от 5 до 480 минут.',
}

type Values = Record<keyof typeof messages, string>
type Props = { ready: boolean; onCreated: () => void }

const control = 'w-full rounded-lg border bg-background p-3 outline-none focus:border-ring focus:ring-3 focus:ring-ring/30 aria-invalid:border-destructive'

export function CreateEventTypeForm({ ready, onCreated }: Props) {
  const [errors, setErrors] = useState<Partial<Values>>({})
  const [status, setStatus] = useState<'idle' | 'saving' | 'created' | 'unknown' | 'failed'>('idle')
  const [revision, setRevision] = useState(0)

  async function submit(values: Values) {
    if (!ready || status === 'saving' || status === 'unknown') return
    setStatus('saving')
    setErrors({})
    try {
      await change<EventType>('/owner/event-types', 'POST', {
        ...values,
        durationMinutes: Number(values.durationMinutes),
      })
      setRevision((value) => value + 1)
      setStatus('created')
      onCreated()
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VALIDATION_ERROR') {
        const fields: Partial<Values> = {}
        for (const key of Object.keys(messages) as (keyof Values)[]) {
          if (error.fields[key]) fields[key] = messages[key]
        }
        setErrors(fields)
        setStatus(Object.keys(fields).length ? 'idle' : 'failed')
      } else {
        setStatus(error instanceof ApiError && error.code === 'ATTEMPT_EXPIRED' ? 'failed' : 'unknown')
      }
    }
  }

  return (
    <Form<Values> key={revision} errors={errors} onFormSubmit={submit} className="space-y-5">
      <Field.Root name="name" className="space-y-2">
        <Field.Label className="block font-medium">Название</Field.Label>
        <Field.Control className={control} placeholder="Знакомство" aria-required />
        <Field.Error role="alert" className="text-destructive" />
      </Field.Root>
      <Field.Root name="description" className="space-y-2">
        <Field.Label className="block font-medium">Описание (необязательно)</Field.Label>
        <Field.Control className={control} render={<textarea rows={3} />} />
        <Field.Error role="alert" className="text-destructive" />
      </Field.Root>
      <Field.Root name="durationMinutes" className="space-y-2">
        <Field.Label className="block font-medium">Длительность в минутах</Field.Label>
        <Field.Control type="number" step="any" className={control} aria-required />
        <Field.Error role="alert" className="text-destructive" />
      </Field.Root>
      <Button type="submit" size="lg" disabled={!ready || status === 'saving' || status === 'unknown'}>
        {status === 'saving' ? 'Сохраняем…' : 'Создать тип'}
      </Button>
      {status === 'created' && <p role="status">Тип события создан.</p>}
      {status === 'failed' && <p role="alert">Не удалось создать тип. Обновите список типов.</p>}
      {status === 'unknown' && (
        <p role="alert">Ответ не получен. Тип мог сохраниться. Проверьте список перед новой попыткой.</p>
      )}
    </Form>
  )
}
