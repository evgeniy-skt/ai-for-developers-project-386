import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EventTypeSummary } from '@/components/EventTypeSummary'
import { TestDataNotice } from '@/components/TestDataNotice'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import type { EventType } from '@/lib/api'
import { useApi } from '@/lib/use-api'
import { CreateEventTypeForm } from './owner/CreateEventTypeForm'

export function OwnerEventTypesPage() {
  const types = useApi<{ items: EventType[] }>('/owner/event-types?state=active')

  return (
    <main className="min-h-svh bg-primary/5 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <nav className="flex flex-wrap items-center justify-between">
          <Link to="/" className={buttonVariants({ variant: 'link' })}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Вернуться на главную
          </Link>
          <div className="flex gap-2">
            <Link to="/owner/schedule" className={buttonVariants({ variant: 'outline' })}>
              Расписание
            </Link>
            <Link to="/booking" className={buttonVariants({ variant: 'outline' })}>
              Каталог гостя
            </Link>
          </div>
        </nav>
        <div>
          <p className="mb-1 text-sm font-medium text-primary">Раздел владельца</p>
          <h1 className="text-3xl font-semibold tracking-tight">Типы событий</h1>
        </div>
        <TestDataNotice />
        <div className="grid items-start gap-6 md:grid-cols-2">
          <Card className="p-2 py-6">
            <CardHeader>
              <h2 className="text-xl font-semibold">Новый тип события</h2>
            </CardHeader>
            <CardContent>
              <CreateEventTypeForm ready={!!types.data} onCreated={types.reload} />
            </CardContent>
          </Card>
          <Card className="p-2 py-6">
            <CardHeader>
              <h2 className="text-xl font-semibold">Активные типы</h2>
            </CardHeader>
            <CardContent>
              {types.failed ? (
                <div role="alert" className="space-y-3">
                  <p>Не удалось загрузить список типов.</p>
                  <Button onClick={types.reload}>Повторить загрузку</Button>
                </div>
              ) : !types.data ? (
                <p role="status">Загружаем список…</p>
              ) : !types.data.items.length ? (
                <p>Создайте первый тип события, чтобы гости увидели его в каталоге.</p>
              ) : (
                <ul className="divide-y">
                  {types.data.items.map((item) => (
                    <li key={item.id} className="py-4 first:pt-0 last:pb-0">
                      <EventTypeSummary item={item} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  )
}
