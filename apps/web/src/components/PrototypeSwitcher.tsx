import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { type PrototypeVariant } from '@/components/usePrototypeVariant'

interface PrototypeSwitcherProps {
  current: PrototypeVariant
  currentIndex: number
  showVariant: (index: number) => void
}

export function PrototypeSwitcher({
  current,
  currentIndex,
  showVariant,
}: PrototypeSwitcherProps) {
  if (!import.meta.env.DEV) return null

  return (
    <nav
      aria-label="Варианты прототипа"
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground p-1.5 text-background shadow-2xl"
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Предыдущий вариант"
        className="rounded-full text-background hover:bg-background/15 hover:text-background"
        onClick={() => showVariant(currentIndex - 1)}
      >
        <ArrowLeft aria-hidden="true" />
      </Button>
      <span className="min-w-40 text-center text-xs font-medium whitespace-nowrap sm:text-sm">
        {current.key} · {current.name}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Следующий вариант"
        className="rounded-full text-background hover:bg-background/15 hover:text-background"
        onClick={() => showVariant(currentIndex + 1)}
      >
        <ArrowRight aria-hidden="true" />
      </Button>
    </nav>
  )
}
