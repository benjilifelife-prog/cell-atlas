import { reactionsIn } from '../data/loader'
import type { Reaction } from '../data/schema'
import { pinTo, reactionAnchorKey } from '../scene/screenAnchors'
import { useAtlasStore } from '../state/useAtlasStore'
import { StepBadge } from './StepBadge'

function ReactionBadge({ reaction }: { reaction: Reaction }) {
  const selected = useAtlasStore((state) => state.selectedReactionId === reaction.id)
  const hovered = useAtlasStore((state) => state.hoveredReactionId === reaction.id)
  const selectReaction = useAtlasStore((state) => state.selectReaction)
  const setHoveredReaction = useAtlasStore((state) => state.setHoveredReaction)
  const state = selected ? 'is-selected' : hovered ? 'is-hovered' : ''

  return (
    <div className={`screen-anchor ${state}`} ref={pinTo(reactionAnchorKey(reaction.id))}>
      <button
        type="button"
        className={`reaction-badge ${state}`}
        aria-label={reaction.name}
        onClick={() => selectReaction(reaction.id)}
        onPointerEnter={() => setHoveredReaction(reaction.id)}
        onPointerLeave={() => setHoveredReaction(null)}
      >
        <StepBadge reaction={reaction} />
        {/* The name shows only for the hovered or selected reaction, to keep the view clear. */}
        <span className="reaction-badge-name">{reaction.name}</span>
      </button>
    </div>
  )
}

/** Numbered badges pinned to the reaction markers inside the focused organelle. */
export function ReactionBadges() {
  const focusedId = useAtlasStore((state) => state.focus?.organelleId)
  if (!focusedId) return null
  const reactions = reactionsIn(focusedId).flatMap((group) => group.reactions)
  if (reactions.length === 0) return null

  return (
    <div className="label-layer">
      {reactions.map((reaction) => (
        <ReactionBadge key={reaction.id} reaction={reaction} />
      ))}
    </div>
  )
}
