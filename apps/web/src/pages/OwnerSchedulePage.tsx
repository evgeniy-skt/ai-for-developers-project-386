import { ArrowLeft } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { TestDataNotice } from '@/components/TestDataNotice'
import { buttonVariants } from '@/components/ui/button-variants'

const ScheduleEditor = lazy(() => import('./owner/ScheduleForm'))

export function OwnerSchedulePage() {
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
        <Suspense fallback={<p role="status">Загружаем расписание…</p>}>
          <ScheduleEditor />
        </Suspense>
      </div>
    </main>
  )
}
