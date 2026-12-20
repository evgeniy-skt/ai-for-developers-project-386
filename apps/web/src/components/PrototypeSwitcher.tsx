import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'

interface SwitcherProps {
  variants: { key: string; name: string }[]
  current: string
}

export function PrototypeSwitcher({ variants, current }: SwitcherProps) {
  const [params, setParams] = useSearchParams()
  const index = variants.findIndex((variant) => variant.key === current)

  function cycle(step: number) {
    const next = new URLSearchParams(params)
    next.set('variant', variants[(index + step + variants.length) % variants.length].key)
    setParams(next, { replace: true })
    window.scrollTo(0, 0)
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable ||
        target.closest('input, textarea, select, [role="tablist"], [role="dialog"]'))) return
      if (event.key === 'ArrowLeft') cycle(-1)
      if (event.key === 'ArrowRight') cycle(1)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (!import.meta.env.DEV) return null

  return (
    <nav aria-label="Варианты прототипа" className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground p-1.5 text-background shadow-2xl">
      <Button variant="ghost" size="icon" className="rounded-full hover:bg-white/20 hover:text-white" aria-label="Предыдущий вариант" onClick={() => cycle(-1)}>
        <ArrowLeft />
      </Button>
      <span className="min-w-40 text-center text-sm font-medium whitespace-nowrap">
        {current} · {variants[index].name}
      </span>
      <Button variant="ghost" size="icon" className="rounded-full hover:bg-white/20 hover:text-white" aria-label="Следующий вариант" onClick={() => cycle(1)}>
        <ArrowRight />
      </Button>
    </nav>
  )
}
