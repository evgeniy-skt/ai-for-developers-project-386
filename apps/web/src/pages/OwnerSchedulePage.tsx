import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { TestDataNotice } from '@/components/TestDataNotice'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { useApi } from '@/lib/use-api'
import { ScheduleForm, type Schedule } from './owner/ScheduleForm'

export function OwnerSchedulePage() {
  const [month] = useState(() => new Date().toISOString().slice(0, 7))
  const schedule = useApi<Schedule>(`/owner/schedule?month=${month}`)

  return (
    <main className="min-h-svh bg-primary/5 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <nav className="flex flex-wrap items-center justify-between">
          <Link to="/owner/event-types" className={buttonVariants({ variant: 'link' })}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Типы событий
          </Link>
          <Link to="/booking" className={buttonVariants({ variant: 'outline' })}>
            Каталог гостя
          </Link>
        </nav>
        <div>
          <p className="mb-1 text-sm font-medium text-primary">Раздел владельца</p>
          <h1 className="text-3xl font-semibold tracking-tight">Расписание</h1>
        </div>
        <TestDataNotice />
        {schedule.failed ? (
          <div role="alert" className="space-y-3">
            <p>Не удалось загрузить расписание.</p>
            <Button onClick={schedule.reload}>Повторить загрузку</Button>
          </div>
        ) : schedule.data ? (
          <ScheduleForm initial={schedule.data} />
        ) : (
          <p role="status">Загружаем расписание…</p>
        )}
      </div>
    </main>
  )
}
