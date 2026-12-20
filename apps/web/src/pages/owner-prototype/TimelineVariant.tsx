import { useState } from 'react'
import { ChevronRight, Clock3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { Labels } from './MeetingDetails'
import { day, duration, heading, interval, ongoing, time, type ViewProps } from './meetings'

export function TimelineVariant({ meetings, now, open }: ViewProps) {
  const [selected, setSelected] = useState(0)
  const dates = [...new Set(meetings.map((m) => day(m.cancelledAt ?? m.start)))]
  const items = meetings.filter((m) => day(m.cancelledAt ?? m.start) === dates[selected])
  const first = items[0]

  return (
    <div className="grid gap-6 md:grid-cols-[13rem_1fr] md:gap-10">
      <nav aria-label="Дни встреч" className="flex gap-1 overflow-x-auto pb-2 md:flex-col">
        {dates.map((date, index) => (
          <Button
            key={date} variant={index === selected ? 'secondary' : 'ghost'}
            className="h-11 justify-between gap-4 px-4" aria-pressed={index === selected}
            onClick={() => setSelected(index)}
          >
            {date}
            <span className="text-xs">{meetings.filter((m) => day(m.cancelledAt ?? m.start) === date).length}</span>
          </Button>
        ))}
      </nav>
      <section>
        <h2 className="mb-6 font-semibold">
          {first.cancelledAt && 'Дата отмены · '}{heading(first.cancelledAt ?? first.start)}
        </h2>
        {items.map((meeting, index) => {
          const current = ongoing(meeting, now)
          const next = items[index + 1]
          const gap = next && (next.start - meeting.end) / 60_000
          return (
            <div className="grid grid-cols-[4rem_1fr] sm:grid-cols-[5rem_1fr]" key={meeting.id}>
              <div className="flex flex-col gap-1 pt-1 text-sm tabular-nums">
                <span className="font-semibold">{time(meeting.cancelledAt ?? meeting.start)}</span>
                {!meeting.cancelledAt && <span className="text-zinc-500">{time(meeting.end)}</span>}
              </div>
              <div className="relative border-l pl-5">
                <span className={cn('absolute top-2 -left-1.5 size-3 rounded-full ring-4 ring-background', current ? 'bg-emerald-500' : 'bg-primary')} />
                <Card className={cn('relative gap-1 px-4 pr-11', current && 'bg-emerald-50 ring-emerald-200')}>
                  <p className="text-xs text-zinc-600">
                    {meeting.cancelledAt && `${day(meeting.start)}, ${interval(meeting)} · `}{duration(meeting)} мин
                  </p>
                  <h3 className="font-semibold sm:text-base">{meeting.type.title}</h3>
                  <div className="flex flex-wrap items-center gap-2">
                    {meeting.guest.name}
                    <Labels meeting={meeting} now={now} />
                  </div>
                  <Button
                    className="absolute inset-0 h-full w-full justify-end text-zinc-500 hover:bg-primary/5"
                    variant="ghost" aria-label={`Подробнее: ${meeting.guest.name}, ${interval(meeting)}`}
                    onClick={() => open(meeting)}
                  >
                    <ChevronRight />
                  </Button>
                </Card>
                {!meeting.cancelledAt && gap > 0 ? (
                  <p className="flex items-center gap-2 py-4 text-xs text-zinc-600">
                    <Clock3 className="size-3.5" /> До следующей встречи {gap} мин
                  </p>
                ) : <div className="h-3" />}
              </div>
            </div>
          )
        })}
      </section>
    </div>
  )
}
