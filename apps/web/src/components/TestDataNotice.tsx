import { Info } from 'lucide-react'

export function TestDataNotice() {
  return (
    <aside className="flex items-start gap-3 rounded-xl bg-secondary p-4 text-sm leading-6 text-secondary-foreground">
      <Info className="mt-1 size-4 shrink-0" aria-hidden="true" />
      <div>
        <p>
          Все участники видят контакты и могут менять встречи. Используйте вымышленные
          имена и тестовые контакты. Через 7 суток после окончания или отмены встреча
          станет недоступна. При смене группы данные удалим раньше.
        </p>
        <p className="mt-1">
          Пример: Тестовый гость, guest@example.com. Телефон можно не указывать.
          Используйте вымышленные названия и описания встреч.
        </p>
      </div>
    </aside>
  )
}
