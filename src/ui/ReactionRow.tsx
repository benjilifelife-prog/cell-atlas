import { atlas } from '../data/loader'
import type { Reaction } from '../data/schema'
import { goToReaction } from '../scene/navigation'
import { useAtlasStore } from '../state/useAtlasStore'
import { StepBadge } from './StepBadge'

interface ReactionRowProps {
  reaction: Reaction
  /** Also show which organelle the reaction is in, for lists that span the cell. */
  showLocation?: boolean
}

/** One reaction in a list. Clicking flies to it and opens its panel. */
export function ReactionRow({ reaction, showLocation = false }: ReactionRowProps) {
  const selected = useAtlasStore((state) => state.selectedReactionId === reaction.id)
  const hovered = useAtlasStore((state) => state.hoveredReactionId === reaction.id)
  const setHoveredReaction = useAtlasStore((state) => state.setHoveredReaction)
  const state = selected ? 'is-selected' : hovered ? 'is-hovered' : ''

  return (
    <button
      type="button"
      className={`reaction-row ${state}`}
      onClick={() => goToReaction(reaction.id)}
      onPointerEnter={() => setHoveredReaction(reaction.id)}
      onPointerLeave={() => setHoveredReaction(null)}
    >
      <StepBadge reaction={reaction} />
      <span className="reaction-row-name">{reaction.name}</span>
      {showLocation && <span className="reaction-row-location">{atlas.organelleById.get(reaction.organelle)!.name}</span>}
    </button>
  )
}
