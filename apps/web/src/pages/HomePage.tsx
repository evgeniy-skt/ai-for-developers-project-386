import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  Clock3,
  MousePointerClick,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { CalendarPreview } from '@/components/CalendarPreview'
import { buttonVariants } from '@/components/ui/button-variants'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const benefits = [
  {
    title: 'Свободное время',
    description: 'Доступные даты и слоты собраны в одном календаре.',
    icon: CalendarDays,
  },
  {
    title: 'Простой выбор',
    description: 'Сравните варианты и найдите подходящее время.',
    icon: MousePointerClick,
  },
  {
    title: 'Запись за несколько шагов',
    description: 'Выберите слот и подтвердите бронирование.',
    icon: CalendarCheck2,
  },
]

const steps = [
  'Откройте страницу бронирования',
  'Выберите дату и свободный слот',
  'Подтвердите запись',
]

export function HomePage() {
  return (
    <div className="min-h-svh bg-background">
      <header className="border-b border-border/70">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="rounded-lg bg-primary/10 p-2 text-primary">
              <CalendarDays className="size-5" aria-hidden="true" />
            </span>
            <span className="text-sm sm:text-base">Календарь звонков</span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link to="/owner/event-types" className={buttonVariants({ variant: 'ghost' })}>
              Раздел владельца
            </Link>
            <Link
              to="/booking"
              className={buttonVariants({
                variant: 'outline',
                className: 'hidden sm:inline-flex',
              })}
            >
              Забронировать слот
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="overflow-hidden bg-primary/5">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:px-8 lg:py-24">
            <div className="space-y-8 text-center lg:text-left">
              <div className="space-y-5">
                <h1 className="font-heading text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                  Забронируйте звонок{' '}
                  <span className="text-primary">в удобное время</span>
                </h1>
                <p className="mx-auto max-w-xl text-lg leading-8 text-muted-foreground lg:mx-0">
                  Выберите свободный слот в календаре — без лишней переписки.
                </p>
              </div>
              <Link
                to="/booking"
                className={buttonVariants({
                  size: 'lg',
                  className: 'h-11 px-5',
                })}
              >
                Забронировать слот
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Link>
            </div>
            <div className="flex justify-center lg:justify-end">
              <CalendarPreview />
            </div>
          </div>
        </section>

        <section aria-labelledby="benefits-title" className="py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 max-w-2xl space-y-3">
              <h2
                id="benefits-title"
                className="font-heading text-3xl font-semibold tracking-tight"
              >
                Преимущества
              </h2>
              <p className="text-muted-foreground">
                Всё необходимое, чтобы выбрать время звонка.
              </p>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {benefits.map(({ title, description, icon: Icon }) => (
                <Card key={title} className="gap-5 py-6">
                  <CardHeader className="gap-4">
                    <div className="w-fit rounded-xl bg-primary/10 p-3 text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-lg">{title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="leading-6">
                      {description}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="steps-title" className="bg-muted/40 py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 space-y-3 text-center">
              <h2
                id="steps-title"
                className="font-heading text-3xl font-semibold tracking-tight"
              >
                Как это работает
              </h2>
              <p className="text-muted-foreground">
                Три шага до бронирования удобного времени.
              </p>
            </div>
            <ol className="grid gap-8 md:grid-cols-3">
              {steps.map((step, index) => (
                <li
                  key={step}
                  className="flex flex-col items-center gap-4 text-center"
                >
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-primary font-semibold text-primary-foreground shadow-lg shadow-primary/15">
                    {index + 1}
                  </span>
                  <p className="max-w-56 font-medium">{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground sm:py-16">
            <div className="space-y-3">
              <Clock3 className="mx-auto size-7" aria-hidden="true" />
              <h2 className="font-heading text-3xl font-semibold tracking-tight">
                Готовы выбрать время?
              </h2>
            </div>
            <Link
              to="/booking"
              className={buttonVariants({
                variant: 'secondary',
                size: 'lg',
                className:
                  'h-11 bg-background px-5 text-primary hover:bg-background/90',
              })}
            >
              Забронировать слот
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
