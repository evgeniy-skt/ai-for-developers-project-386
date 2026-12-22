import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EventTypeSummary } from '@/components/EventTypeSummary'
import { TestDataNotice } from '@/components/TestDataNotice'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import type { EventType } from '@/lib/api'
import { useApi } from '@/lib/use-api'

export function BookingPage() {
  const catalog = useApi<{ items: EventType[] }>('/event-types')
  const [selected, setSelected] = useState<EventType | null>(null)

  return (
    <main className="min-h-svh bg-primary/5 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link to="/" className={buttonVariants({ variant: 'link' })}>
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Вернуться на главную
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">Бронирование слота</h1>
        <TestDataNotice />
        <Card className="gap-5 p-2 py-6">
          <CardHeader>
            <h2 className="text-xl font-semibold">Тип встречи</h2>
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
                <p className="text-muted-foreground">Выберите один тип встречи.</p>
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
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
