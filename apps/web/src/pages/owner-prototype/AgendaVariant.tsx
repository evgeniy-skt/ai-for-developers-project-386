import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { Contacts, Labels } from './MeetingDetails'
import { day, duration, heading, interval, ongoing, shortDay, type ViewProps } from './meetings'

export function AgendaVariant({ meetings, now, open }: ViewProps) {
  const [selected, setSelected] = useState<string>()
  const dates = new Map<string, number>()
  for (const meeting of meetings) {
    const at = meeting.cancelledAt ?? meeting.start
    dates.set(day(at), at)
  }
  const ordered = [...dates.values()].sort((a, b) => a - b)
  const first = meetings[0]
  const at = dates.get(selected ?? day(first.cancelledAt ?? first.start))!
  const index = ordered.indexOf(at)
  const previous = ordered[index - 1]
  const next = ordered[index + 1]
  const items = meetings.filter((m) => day(m.cancelledAt ?? m.start) === day(at))

  return (
    <div className="space-y-3">
      <nav aria-label="Дни встреч" className="mb-5 grid grid-cols-[auto_1fr_auto] items-center gap-2">
        <Button
          variant="outline" aria-label={previous ? `Раньше: ${day(previous)}` : 'Нет более ранних записей'}
          disabled={!previous} onClick={() => previous && setSelected(day(previous))}
          className="min-w-9 px-1 text-xs sm:min-w-28 sm:text-sm"
        >
          <ChevronLeft /> {previous && shortDay(previous)}
        </Button>
        <h2 className="text-center text-sm font-semibold text-zinc-700 sm:text-base" aria-live="polite">
          {first.cancelledAt && <span className="block text-xs font-normal text-zinc-500">Дата отмены</span>}
          {heading(at)}
        </h2>
        <Button
          variant="outline" aria-label={next ? `Позже: ${day(next)}` : 'Нет более поздних записей'}
          disabled={!next} onClick={() => next && setSelected(day(next))}
          className="min-w-9 px-1 text-xs sm:min-w-28 sm:text-sm"
        >
          {next && shortDay(next)} <ChevronRight />
        </Button>
      </nav>
      {items.map((meeting) => {
        const { guest, start, cancelledAt, type } = meeting
        const current = ongoing(meeting, now)
        return (
          <Card key={meeting.id} className={cn(
            'relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 rounded-2xl px-4 py-4 shadow-xs sm:grid-cols-[9rem_1fr_auto] sm:px-6 lg:grid-cols-[10rem_1fr_15rem_auto]',
            current && 'bg-emerald-50/50 ring-emerald-200',
          )}>
            <div className="col-span-2 flex flex-wrap items-baseline gap-2 sm:col-span-1 sm:flex-col sm:gap-1">
              {cancelledAt && <span className="text-xs text-zinc-600">{day(start)}</span>}
              <span className={cn('font-semibold tabular-nums', day(start) === day(meeting.end) ? 'text-lg' : 'text-sm text-balance')}>
                {interval(meeting)}
              </span>
              <span className="text-sm text-zinc-600">{duration(meeting)} мин</span>
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold sm:text-base">{type.title}</h3>
                <Labels meeting={meeting} now={now} />
              </div>
              <p className="text-zinc-700">{guest.name}</p>
            </div>
            <div className="relative z-10 col-start-1 row-start-3 w-fit text-sm sm:col-start-2 sm:row-start-2 lg:col-start-auto lg:row-start-auto">
              <Contacts guest={guest} />
            </div>
            <Button
              variant="ghost" size="icon" aria-label={`Подробнее: ${guest.name}, ${interval(meeting)}`}
              className="static! col-start-2 row-start-2 text-zinc-500 after:absolute after:inset-0 after:rounded-2xl hover:text-primary after:hover:bg-primary/5 sm:col-start-3 sm:row-start-1 lg:col-start-4"
              onClick={() => open(meeting)}
            >
              <ChevronRight />
            </Button>
          </Card>
        )
      })}
    </div>
  )
}
