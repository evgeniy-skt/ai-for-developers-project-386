import { useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Input } from '@base-ui/react/input'
import { Button } from '@/components/ui/button'
import { Contacts, Labels } from './MeetingDetails'
import { day, duration, interval, type ViewProps } from './meetings'

export function TableVariant({ meetings, now, open }: ViewProps) {
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)
  const matches = meetings.filter(({ guest }) =>
    [guest.name, guest.email, guest.phone].some((value) =>
      value.toLowerCase().replaceAll(' ', '').includes(search.toLowerCase().replaceAll(' ', '')),
    ),
  )
  const rows = matches.slice(offset, offset + 10)

  return (
    <div className="space-y-4 text-sm">
      <label className="flex max-w-md items-center gap-2 rounded-lg border bg-background px-3 focus-within:ring-2 focus-within:ring-ring/40">
        <Search className="size-4 text-zinc-500" />
        <Input type="search" className="h-10 w-full outline-none" placeholder="Имя, почта или телефон гостя" aria-label="Поиск гостя"
          value={search} onChange={(event) => { setSearch(event.target.value); setOffset(0) }} />
      </label>
      <div className="overflow-hidden rounded-xl border bg-background">
        <table className="block w-full text-left md:table">
          <thead className="hidden border-b bg-muted/80 text-xs text-zinc-600 md:table-header-group">
            <tr className="*:p-4 *:font-medium">
              <th>Гость</th><th>Контакты</th><th>Дата и время</th><th>Тип встречи</th><th><span className="sr-only">Действия</span></th>
            </tr>
          </thead>
          <tbody className="block divide-y md:table-row-group">
            {rows.map((meeting) => (
              <tr key={meeting.id} className="grid grid-cols-[1fr_auto] gap-2 p-4 hover:bg-secondary/20 md:table-row md:*:px-4 md:*:py-3">
                <td className="font-semibold">{meeting.guest.name}</td>
                <td className="col-span-2"><Contacts guest={meeting.guest} /></td>
                <td className="col-span-2 tabular-nums">
                  <p>{day(meeting.start)}</p>
                  <p className="text-zinc-600">{interval(meeting)} · {duration(meeting)} мин</p>
                </td>
                <td className="col-span-2">
                  <p>{meeting.type.title}</p>
                  <Labels meeting={meeting} now={now} />
                </td>
                <td className="col-start-2 row-start-1 text-right">
                  <Button variant="link" size="sm" onClick={() => open(meeting)}>Открыть</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {matches.length ? (
          <div className="flex items-center justify-between border-t px-4 py-3 text-zinc-600">
            <span>{offset + 1}–{offset + rows.length} из {matches.length}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="icon" disabled={!offset} aria-label="Предыдущая страница" onClick={() => setOffset(offset - 10)}><ChevronLeft /></Button>
              <Button variant="outline" size="icon" disabled={offset + 10 >= matches.length} aria-label="Следующая страница" onClick={() => setOffset(offset + 10)}><ChevronRight /></Button>
            </div>
          </div>
        ) : <p className="p-8 text-center">Гость не найден. Попробуйте другое имя, почту или телефон.</p>}
      </div>
    </div>
  )
}
