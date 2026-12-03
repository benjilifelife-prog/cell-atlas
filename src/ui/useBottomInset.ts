import { type RefObject, useLayoutEffect } from 'react'
import { useAtlasStore } from '../state/useAtlasStore'

/**
 * Tells the camera how much of the bottom of the view a panel covers, for as long as the
 * panel is shown, so that the subject is kept above it.
 */
export function useBottomInset(panel: RefObject<HTMLElement | null>, shown: boolean) {
  const setBottomInset = useAtlasStore((state) => state.setBottomInset)
  useLayoutEffect(() => {
    const element = panel.current
    if (!element) return
    const measure = () => setBottomInset(window.innerHeight - element.getBoundingClientRect().top)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      setBottomInset(0)
    }
  }, [panel, shown, setBottomInset])
}
