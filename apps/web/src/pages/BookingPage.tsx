import { ArrowLeft, ArrowRight } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import { EventTypeSummary } from '@/components/EventTypeSummary'
import { TestDataNotice } from '@/components/TestDataNotice'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import type { EventType } from '@/lib/api'
import type { Confirmation } from '@/lib/bookings'
import type { SlotSelection } from '@/lib/slots'
import { useApi } from '@/lib/use-api'
import { BookingConfirmation } from './booking/BookingConfirmation'
import { ContactsStep } from './booking/ContactsStep'

const SlotStep = lazy(() => import('./booking/SlotStep'))
const steps = ['Тип встречи', 'Дата и время', 'Контакты']

function Catalog({ onChoose }: { onChoose: (id: string) => void }) {
  const catalog = useApi<{ items: EventType[] }>('/event-types')
  const [selected, setSelected] = useState<EventType | null>(null)

  return (
    <>
      <CardHeader className="border-b">
        <h2 className="text-xl font-semibold">Что хотите обсудить?</h2>
        <p className="text-muted-foreground">Выберите один тип встречи.</p>
      </CardHeader>
      <CardContent>
        {catalog.failed ? (
          <div role="alert" className="space-y-3">
            <p>Не удалось загрузить каталог.</p>
            <Button onClick={catalog.reload}>Повторить загрузку</Button>
          </div>
        ) : !catalog.data ? (
          <p role="status">Загружаем каталог…</p>
        ) : !catalog.data.items.length ? (
          <p role="status">Запись пока недоступна</p>
        ) : (
          <div className="grid gap-3">
            {catalog.data.items.map((item) => (
              <Button
                key={item.id}
                type="button"
                variant="outline"
                aria-pressed={item.id === selected?.id}
                onClick={() => setSelected(item)}
                className="h-auto min-w-0 rounded-xl p-4 text-left whitespace-normal aria-pressed:border-primary aria-pressed:bg-primary/5 aria-pressed:ring-2 aria-pressed:ring-primary/20"
              >
                <EventTypeSummary item={item} />
              </Button>
            ))}
            <Button size="lg" className="mt-2 justify-self-end" disabled={!selected} onClick={() => selected && onChoose(selected.id)}>
              Выбрать время
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>
          </div>
        )}
      </CardContent>
    </>
  )
}

export function BookingPage() {
  const [eventTypeId, setEventTypeId] = useState<string>()
  const [unavailable, setUnavailable] = useState(false)
  const [timeZone, setTimeZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
  const [selection, setSelection] = useState<SlotSelection>()
  const [confirmation, setConfirmation] = useState<Confirmation>()
  const active = selection ? 2 : eventTypeId ? 1 : 0

  return (
    <main className="min-h-svh bg-primary/5 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link to="/" className={buttonVariants({ variant: 'link' })}>
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Вернуться на главную
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">Бронирование слота</h1>
        <TestDataNotice />
        {!confirmation && <ol className="grid grid-cols-3 gap-2" aria-label="Шаги бронирования">
          {steps.map((label, index) => (
            <li
              key={label}
              aria-current={index === active ? 'step' : undefined}
              className={`rounded-lg border px-2 py-3 text-center text-xs sm:text-sm ${
                index === active
                  ? 'border-primary bg-primary/10 font-medium text-primary'
                  : index < active
                    ? 'border-primary/20 bg-primary/5 text-primary'
                    : 'bg-background text-muted-foreground'
              }`}
            >
              {index + 1}. {label}
            </li>
          ))}
        </ol>}
        <Card className="gap-5 p-2 py-6">
          {confirmation ? (
            <BookingConfirmation {...confirmation} timeZone={timeZone} onNew={() => {
              setConfirmation(undefined)
              setSelection(undefined)
              setEventTypeId(undefined)
            }} />
          ) : selection ? (
            <ContactsStep
              selection={selection}
              timeZone={timeZone}
              onBack={() => setSelection(undefined)}
              onBooked={setConfirmation}
            />
          ) : eventTypeId ? (
            <Suspense fallback={<CardContent role="status">Загружаем свободное время…</CardContent>}>
              <SlotStep
                eventTypeId={eventTypeId}
                timeZone={timeZone}
                onTimeZoneChange={setTimeZone}
                onBack={() => setEventTypeId(undefined)}
                onUnavailable={() => {
                  setUnavailable(true)
                  setEventTypeId(undefined)
                }}
                onChoose={setSelection}
              />
            </Suspense>
          ) : (
            <>
              {unavailable && <CardContent role="alert">Выбранный тип встречи больше недоступен.</CardContent>}
              <Catalog onChoose={(id) => {
                setUnavailable(false)
                setEventTypeId(id)
              }} />
            </>
          )}
        </Card>
      </div>
    </main>
  )
}
