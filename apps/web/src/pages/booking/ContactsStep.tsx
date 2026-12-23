import { Form } from '@base-ui/react/form'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CardContent, CardHeader } from '@/components/ui/card'
import { ApiError } from '@/lib/api'
import { book, guestErrors, type Confirmation, type GuestDetails } from '@/lib/bookings'
import type { SlotSelection } from '@/lib/slots'
import { GuestFields } from './GuestFields'
import { SlotSummary } from './SlotSummary'

type Props = {
  selection: SlotSelection
  timeZone: string
  onBack: () => void
  onBooked: (result: Confirmation) => void
}

const refusals: Record<string, string> = {
  SLOT_TAKEN: 'Это время уже занято.',
  SLOT_UNAVAILABLE: 'Это время больше не подходит.',
  EVENT_TYPE_CHANGED: 'Условия встречи изменились. Проверьте их в календаре.',
  EVENT_TYPE_ARCHIVED: 'Этот тип встречи больше недоступен.',
  NOT_FOUND: 'Этот тип встречи больше недоступен.',
  ATTEMPT_EXPIRED: 'Срок подтверждения истёк.',
}

export function ContactsStep({ selection, timeZone, onBack, onBooked }: Props) {
  const [status, setStatus] = useState<'idle' | 'saving' | 'unknown'>('idle')
  const [errors, setErrors] = useState<Partial<GuestDetails>>({})
  const [refusal, setRefusal] = useState<string>()

  async function submit(details: GuestDetails) {
    if (status !== 'idle' || refusal) return
    setStatus('saving')
    setErrors({})
    try {
      onBooked(await book(selection, details))
    } catch (error) {
      if (!(error instanceof ApiError) || error.code === 'INTERNAL_ERROR') {
        setStatus('unknown')
        return
      }
      setStatus('idle')
      const fields = guestErrors(error.fields)
      if (Object.keys(fields).length) setErrors(fields)
      else setRefusal(refusals[error.code] ?? 'Выберите время ещё раз.')
    }
  }

  return (
    <>
      <CardHeader className="border-b">
        <h2 className="text-xl font-semibold">Как к вам обращаться?</h2>
        <SlotSummary {...selection} timeZone={timeZone} />
      </CardHeader>
      <CardContent>
        <Form<GuestDetails> autoComplete="off" errors={errors} onFormSubmit={submit} className="space-y-5">
          <GuestFields />
          {refusal ? (
            <p role="alert">{refusal} Запись не создана.</p>
          ) : <p className="text-sm text-muted-foreground">Выбор времени не резервирует слот.</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button type="button" variant="ghost" disabled={status !== 'idle'} onClick={onBack}>
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              Назад
            </Button>
            <Button type="submit" size="lg" disabled={status !== 'idle' || !!refusal}>
              {status === 'saving' ? 'Сохраняем…' : 'Подтвердить запись'}
            </Button>
          </div>
          {status === 'unknown' && <p role="alert">Не удалось получить ответ. Запись могла сохраниться.</p>}
        </Form>
      </CardContent>
    </>
  )
}
