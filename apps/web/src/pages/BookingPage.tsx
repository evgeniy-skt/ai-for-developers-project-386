import { ArrowLeft, CalendarClock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button-variants'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card'

export function BookingPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-primary/5 p-4 sm:p-6">
      <Card className="w-full max-w-lg shadow-xl shadow-primary/5">
        <CardHeader className="justify-items-center gap-4 px-6 pt-10 text-center sm:px-10">
          <div className="rounded-2xl bg-primary/10 p-4 text-primary">
            <CalendarClock className="size-8" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
              Бронирование слота
            </h1>
            <CardDescription className="text-base">
              Страница в разработке
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-8 px-6 pb-10 text-center sm:px-10">
          <p className="text-muted-foreground">
            Здесь можно будет выбрать дату и свободный слот.
          </p>
          <Link
            to="/"
            className={buttonVariants({ size: 'lg', className: 'h-11 px-5' })}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Вернуться на главную
          </Link>
        </CardContent>
      </Card>
    </main>
  )
}
