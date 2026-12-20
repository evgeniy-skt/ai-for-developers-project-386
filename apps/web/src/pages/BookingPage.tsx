import { ArrowLeft, CalendarDays } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import { GuestBookingPrototype } from '@/pages/booking-prototype/GuestBookingPrototype'

export function BookingPage() {
  return (
    <div className="min-h-svh bg-primary/5 py-6 sm:py-8">
      <header className="mx-auto mb-8 flex w-full max-w-7xl flex-col gap-5 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Вернуться на главную
          </Link>
          <span className="rounded-full bg-primary/10 p-2 text-primary">
            <CalendarDays className="size-5" aria-hidden="true" />
          </span>
        </div>
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground">
              Прототип
            </span>
            <span className="text-xs text-muted-foreground">
              Страница в разработке
            </span>
          </div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
            Бронирование слота
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Три варианта гостевого сценария. Данные не сохраняются.
          </p>
        </div>
      </header>
      <main>
        <GuestBookingPrototype />
      </main>
    </div>
  )
}
