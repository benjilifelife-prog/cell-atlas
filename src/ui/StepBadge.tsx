import type { CSSProperties } from 'react'
import { stepNumber } from '../data/loader'
import type { Reaction } from '../data/schema'
import { pathwayColor } from '../scene/palette'

/** A reaction's step number within its pathway, in the pathway's colour. */
export function StepBadge({ reaction }: { reaction: Reaction }) {
  const style = { '--pathway': pathwayColor(reaction.pathway) } as CSSProperties
  return (
    <span className="step-badge" style={style}>
      {stepNumber(reaction)}
    </span>
  )
}
