import { Dialog } from '@base-ui/react/dialog'
import { useState } from 'react'
import { CalendarClock, CalendarX, Mail, Pencil, Phone, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { day, duration, heading, interval, ongoing, time, type Meeting } from './meetings'

export function Contacts({ guest }: Pick<Meeting, 'guest'>) {
  if (!guest.email && !guest.phone) return <span className="text-muted-foreground">Контакты не указаны</span>

  return (
    <div className="flex flex-col gap-1">
      {guest.email && (
        <a className="flex w-fit items-center gap-2 hover:underline" href={`mailto:${guest.email}`}>
          <Mail className="size-3.5 text-muted-foreground" /> {guest.email}
        </a>
      )}
      {guest.phone && (
        <a className="flex w-fit items-center gap-2 hover:underline" href={`tel:${guest.phone.replaceAll(' ', '')}`}>
          <Phone className="size-3.5 text-muted-foreground" /> {guest.phone}
        </a>
      )}
    </div>
  )
}

export function Labels({ meeting, now }: { meeting: Meeting; now: number }) {
  return (
    <>
      {ongoing(meeting, now) && (
        <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-100 px-2 py-1 text-xs font-medium text-emerald-800">
          <span className="size-1.5 rounded-full bg-emerald-600" /> Идёт сейчас
        </span>
      )}
      {meeting.type.archived && <span className="rounded-md bg-muted px-2 py-1 text-xs text-zinc-600">Тип в архиве</span>}
      {meeting.cancelledAt && (
        <span className="text-xs font-medium text-rose-700">
          Отменена {day(meeting.cancelledAt)} в {time(meeting.cancelledAt)}
        </span>
      )}
    </>
  )
}

interface DetailsProps {
  meeting: Meeting
  now: number
  close: () => void
}

export function MeetingDetails({ meeting, now, close }: DetailsProps) {
  const [action, setAction] = useState('')
  const { guest, type } = meeting
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) close() }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/30" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[92svh] w-[min(92vw,28rem)] -translate-1/2 space-y-5 overflow-auto rounded-2xl bg-background p-6 text-sm shadow-xl">
          <Dialog.Close render={<Button size="icon" variant="ghost" />} aria-label="Закрыть" className="absolute top-4 right-4">
            <X />
          </Dialog.Close>
          <div className="space-y-2 pr-7">
            <Dialog.Title className="text-xl font-semibold">{type.title}</Dialog.Title>
            <Labels meeting={meeting} now={now} />
            {type.description && <Dialog.Description className="text-zinc-600">{type.description}</Dialog.Description>}
          </div>
          <div className="space-y-1 rounded-xl bg-secondary/60 p-4">
            <p>{heading(meeting.start)}</p>
            <p className="text-lg font-semibold">{interval(meeting)} · {duration(meeting)} мин</p>
            <p className="text-xs text-zinc-600">Москва (UTC+3)</p>
          </div>
          <div className="space-y-2">
            <p className="font-semibold">{guest.name}</p>
            <Contacts guest={guest} />
          </div>
          {!meeting.cancelledAt && meeting.start > now && (
            <div className="grid gap-2 border-t pt-4">
              <Button variant="outline" onClick={() => setAction('Изменить данные гостя')}>
                <Pencil /> Изменить данные гостя
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => setAction('Перенести')}><CalendarClock /> Перенести</Button>
                <Button variant="destructive" onClick={() => setAction('Отменить')}><CalendarX /> Отменить</Button>
              </div>
              {action && <p role="status" className="mt-2 text-zinc-600">«{action}» — пример действия. Прототип не меняет бронирование.</p>}
            </div>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
