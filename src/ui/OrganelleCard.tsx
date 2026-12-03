import { atlas, reactionsIn } from '../data/loader'
import { useAtlasStore } from '../state/useAtlasStore'
import { ReactionRow } from './ReactionRow'

/** The reactions that happen in an organelle, grouped by pathway. */
function ReactionList({ organelleId }: { organelleId: string }) {
  const groups = reactionsIn(organelleId)
  if (groups.length === 0) return <p className="empty-note">No reactions in the atlas are located here.</p>

  return (
    <div className="reaction-list">
      <h3>Reactions here</h3>
      {groups.map(({ pathwayId, reactions }) => (
        <section key={pathwayId}>
          <h4>{atlas.pathwayById.get(pathwayId)!.name}</h4>
          {reactions.map((reaction) => (
            <ReactionRow key={reaction.id} reaction={reaction} />
          ))}
        </section>
      ))}
    </div>
  )
}

/** Name and description of the focused organelle, its reactions, and the way back to the overview. */
export function OrganelleCard({ organelleId }: { organelleId: string }) {
  const clearFocus = useAtlasStore((state) => state.clearFocus)
  const organelle = atlas.organelleById.get(organelleId)!

  return (
    <div className="organelle-card">
      <button type="button" className="back-link" onClick={clearFocus}>
        ← Whole cell
      </button>
      <h2>{organelle.name}</h2>
      <p>{organelle.description}</p>
      <ReactionList organelleId={organelle.id} />
    </div>
  )
}
