import { CalendarDays, Check, Clock3 } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт']
const dates = ['9', '10', '11', '12', '13']
const times = ['10:00', '12:30', '15:00']

export function CalendarPreview() {
  return (
    <Card
      aria-hidden="true"
      className="w-full max-w-md gap-0 rounded-3xl py-0 shadow-2xl shadow-primary/10 ring-primary/10"
    >
      <CardHeader className="border-b border-border/70 px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
            <CalendarDays className="size-5" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-lg">Свободные слоты</CardTitle>
            <CardDescription>Выберите удобное время</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 px-6 py-6">
        <div className="grid grid-cols-5 gap-2 text-center">
          {weekDays.map((day) => (
            <span key={day} className="text-xs text-muted-foreground">
              {day}
            </span>
          ))}
          {dates.map((date) => (
            <div
              key={date}
              className={`flex aspect-square items-center justify-center rounded-xl text-sm font-medium ${
                date === '11'
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                  : 'bg-muted/60'
              }`}
            >
              {date}
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Clock3 className="size-4 text-primary" />
            Доступное время
          </div>
          <div className="grid grid-cols-3 gap-2">
            {times.map((time, index) => (
              <div
                key={time}
                className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-2.5 text-sm ${
                  index === 1
                    ? 'border-primary/30 bg-primary/10 font-medium text-primary'
                    : 'border-border bg-background'
                }`}
              >
                {index === 1 && <Check className="size-3.5" />}
                {time}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
