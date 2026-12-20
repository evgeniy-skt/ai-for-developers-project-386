import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'

export const prototypeVariants = [
  { key: 'A', name: 'Мастер' },
  { key: 'B', name: 'Одна страница' },
  { key: 'C', name: 'Календарь с панелью' },
] as const

export type PrototypeVariant = (typeof prototypeVariants)[number]

export function usePrototypeVariant() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedVariant = searchParams.get('variant')
  const currentIndex = Math.max(
    0,
    prototypeVariants.findIndex((variant) => variant.key === requestedVariant),
  )
  const current = prototypeVariants[currentIndex]

  const showVariant = (index: number) => {
    const wrappedIndex = (index + prototypeVariants.length) % prototypeVariants.length
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('variant', prototypeVariants[wrappedIndex].key)
    setSearchParams(nextParams, { replace: true })
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target
      const isEditing =
        target instanceof HTMLElement &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
          target.isContentEditable)

      if (isEditing) return
      if (event.key === 'ArrowLeft') showVariant(currentIndex - 1)
      if (event.key === 'ArrowRight') showVariant(currentIndex + 1)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return { current, currentIndex, showVariant }
}
