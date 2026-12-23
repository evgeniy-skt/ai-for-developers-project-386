import type { EventType } from '@/lib/api'

export function EventTypeSummary({ item }: { item: EventType }) {
  return (
    <span className="flex w-full min-w-0 items-start justify-between gap-3">
      <span className="min-w-0 wrap-anywhere">
        <span className="block text-base font-medium">{item.name}</span>
        {item.description && (
          <span className="mt-1 block text-sm leading-6 font-normal whitespace-pre-wrap text-muted-foreground">
            {item.description}
          </span>
        )}
      </span>
      <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-medium">
        {item.durationMinutes} мин
      </span>
    </span>
  )
}
