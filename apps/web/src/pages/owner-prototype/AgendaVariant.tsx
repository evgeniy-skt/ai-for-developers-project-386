import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { Contacts, Labels } from './MeetingDetails'
import { day, duration, heading, interval, ongoing, type ViewProps } from './meetings'

export function AgendaVariant({ meetings, now, open }: ViewProps) {
  const [limit, setLimit] = useState(10)

  return (
    <div className="space-y-7">
      {meetings.slice(0, limit).map((meeting, index) => {
        const { guest, start, cancelledAt, type } = meeting
        const previous = meetings[index - 1]
        const showHeading = !previous || day(cancelledAt ?? start) !== day(previous.cancelledAt ?? previous.start)
        const current = ongoing(meeting, now)
        return (
          <div key={meeting.id} className={showHeading ? '' : '-mt-4'}>
            {showHeading && (
              <h2 className="mb-3 text-sm font-semibold text-zinc-700">
                {cancelledAt && 'Дата отмены · '}{heading(cancelledAt ?? start)}
              </h2>
            )}
            <Card className={cn(
              'relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 rounded-2xl px-4 py-4 shadow-xs sm:grid-cols-[9rem_1fr_auto] sm:px-6 lg:grid-cols-[10rem_1fr_15rem_auto]',
              current && 'bg-emerald-50/50 ring-emerald-200',
            )}>
              <div className="col-span-2 flex flex-wrap items-baseline gap-2 sm:col-span-1 sm:flex-col sm:gap-1">
                {cancelledAt && <span className="text-xs text-zinc-600">{day(start)}</span>}
                <span className="text-lg font-semibold tabular-nums">{interval(meeting)}</span>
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
          </div>
        )
      })}
      {limit < meetings.length && (
        <div className="text-center">
          <Button variant="outline" onClick={() => setLimit(limit + 10)}>
            <ChevronDown /> Показать ещё · {Math.min(10, meetings.length - limit)}
          </Button>
        </div>
      )}
    </div>
  )
}
