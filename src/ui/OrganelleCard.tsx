import { atlas, reactionsIn } from '../data/loader'
import { useAtlasStore } from '../state/useAtlasStore'
import { StepBadge } from './StepBadge'

/** The reactions that happen in an organelle, grouped by pathway. Click one to open it. */
function ReactionList({ organelleId }: { organelleId: string }) {
  const selectedReactionId = useAtlasStore((state) => state.selectedReactionId)
  const hoveredReactionId = useAtlasStore((state) => state.hoveredReactionId)
  const selectReaction = useAtlasStore((state) => state.selectReaction)
  const setHoveredReaction = useAtlasStore((state) => state.setHoveredReaction)
  const groups = reactionsIn(organelleId)
  if (groups.length === 0) return null

  return (
    <div className="reaction-list">
      <h3>Reactions here</h3>
      {groups.map(({ pathwayId, reactions }) => (
        <section key={pathwayId}>
          <h4>{atlas.pathwayById.get(pathwayId)!.name}</h4>
          <ol>
            {reactions.map((reaction) => {
              const state = reaction.id === selectedReactionId ? 'is-selected' : reaction.id === hoveredReactionId ? 'is-hovered' : ''
              return (
                <li key={reaction.id}>
                  <button
                    type="button"
                    className={`reaction-list-item ${state}`}
                    onClick={() => selectReaction(reaction.id)}
                    onPointerEnter={() => setHoveredReaction(reaction.id)}
                    onPointerLeave={() => setHoveredReaction(null)}
                  >
                    <StepBadge reaction={reaction} />
                    {reaction.name}
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}

/** Name and description of the focused organelle, its reactions, and the way back to the overview. */
export function OrganelleCard() {
  const focusedId = useAtlasStore((state) => state.focus?.organelleId)
  const clearFocus = useAtlasStore((state) => state.clearFocus)
  const organelle = focusedId ? atlas.organelleById.get(focusedId) : undefined
  if (!organelle) return null

  return (
    <aside className="organelle-card">
      <h2>{organelle.name}</h2>
      <p>{organelle.description}</p>
      <ReactionList organelleId={organelle.id} />
      <button type="button" className="button" onClick={clearFocus}>
        ← Back to cell
      </button>
    </aside>
  )
}
