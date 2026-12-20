import { Tabs } from '@base-ui/react/tabs'
import { CalendarDays, CalendarOff, Globe2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PrototypeSwitcher } from '@/components/PrototypeSwitcher'
import { AgendaVariant } from './AgendaVariant'
import { TableVariant } from './TableVariant'
import { TimelineVariant } from './TimelineVariant'
import { MeetingDetails } from './MeetingDetails'
import { meetingsFor, moment, tabs, type Meeting } from './meetings'

// Compare the same bookings at /prototype/owner-meetings?variant=A, B or C.
const variants = [
  { key: 'A', name: 'Список по дням', View: AgendaVariant },
  { key: 'B', name: 'Таблица', View: TableVariant },
  { key: 'C', name: 'По часам', View: TimelineVariant },
]

const emptyMessages = {
  Предстоящие: ['Предстоящих встреч нет', 'Когда гость забронирует время, встреча появится здесь.'],
  Прошедшие: ['Прошедших встреч пока нет', 'Здесь появятся встречи, время которых закончилось.'],
  Отменённые: ['Отменённых встреч нет', 'Здесь появятся встречи, которые отменили.'],
}

export function OwnerMeetingsPrototype() {
  const [params] = useSearchParams()
  const [scenario, setScenario] = useState('10:15')
  const [selected, setSelected] = useState<Meeting | null>(null)
  const { key, View } = variants.find((variant) => variant.key === params.get('variant')) ?? variants[0]
  const empty = scenario === 'empty'
  const now = moment(21, empty ? '10:15' : scenario)

  return (
    <div className="min-h-svh bg-zinc-50/80 text-zinc-950">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="rounded-lg bg-primary/10 p-2 text-primary"><CalendarDays className="size-5" /></span>
            Календарь звонков
          </Link>
          <label className="flex items-center gap-2 text-xs text-zinc-600">
            Прототип
            <select className="rounded-lg border bg-background p-2 text-sm text-foreground" aria-label="Сценарий прототипа"
              value={scenario} onChange={(event) => setScenario(event.target.value)}>
              <option value="00:10">00:10 · Через полночь</option>
              <option value="10:15">10:15 · Встреча идёт</option>
              <option value="10:45">10:45 · Встреча закончилась</option>
              <option value="11:00">11:00 · Следующая началась</option>
              <option value="15:00">15:00 · На сегодня всё</option>
              <option value="empty">Нет встреч</option>
            </select>
          </label>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-7 pb-28 sm:px-8 sm:pt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Мои встречи</h1>
          <p className="flex items-center gap-2 text-sm text-zinc-600">
            <Globe2 className="size-4" /> Москва (UTC+3) · 21 декабря 2026
          </p>
        </div>
        <Tabs.Root defaultValue={tabs[0]}>
          <Tabs.List aria-label="Встречи владельца" className="mb-6 flex justify-between border-b sm:justify-start sm:gap-8">
            {tabs.map((tab) => (
              <Tabs.Tab key={tab} value={tab} className="border-b-2 border-transparent py-3 text-xs font-medium text-zinc-600 hover:text-primary data-active:border-primary data-active:text-primary sm:text-sm">
                {tab}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {tabs.map((tab) => {
            const meetings = empty ? [] : meetingsFor(tab, now)
            const [title, description] = emptyMessages[tab]
            return (
              <Tabs.Panel key={tab} value={tab}>
                {meetings.length ? (
                  <View key={scenario} meetings={meetings} now={now} open={setSelected} />
                ) : (
                  <div className="rounded-2xl border border-dashed bg-background px-6 py-20 text-center">
                    <CalendarOff className="mx-auto mb-4 size-8 text-primary" />
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <p className="mt-2 text-sm text-zinc-600">{description}</p>
                  </div>
                )}
              </Tabs.Panel>
            )
          })}
        </Tabs.Root>
      </main>
      {selected && <MeetingDetails meeting={selected} now={now} close={() => setSelected(null)} />}
      <PrototypeSwitcher variants={variants} current={key} />
    </div>
  )
}
