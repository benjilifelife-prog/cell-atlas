import type { Flux } from '../data/study'

/** A small arrow for a step or pathway that the fed or fasted state speeds up or slows down. */
export function FluxMark({ flux }: { flux: Flux | undefined }) {
  if (!flux || flux === 'same') return null
  return (
    <span className={`flux-mark is-${flux}`} title={flux === 'up' ? 'More active in this state' : 'Less active in this state'}>
      {flux === 'up' ? '▲' : '▼'}
    </span>
  )
}
