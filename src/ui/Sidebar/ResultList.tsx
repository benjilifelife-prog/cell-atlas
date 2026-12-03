import { atlas } from '../../data/loader'
import { searchReactions } from '../../lib/search'
import { useAtlasStore } from '../../state/useAtlasStore'
import { ReactionRow } from '../ReactionRow'

/** The reactions matching the search box and filters, grouped by pathway. */
export function ResultList() {
  const filter = useAtlasStore((state) => state.filter)
  const clearFilter = useAtlasStore((state) => state.clearFilter)
  const results = searchReactions(atlas, filter)
  const byPathway = Map.groupBy(results, (reaction) => reaction.pathway)
  const pathway = filter.pathwayId ? atlas.pathwayById.get(filter.pathwayId) : undefined

  return (
    <div className="result-list">
      <div className="result-count">
        <span>
          {results.length} {results.length === 1 ? 'reaction' : 'reactions'}
        </span>
        <button type="button" className="text-button" onClick={clearFilter}>
          Clear
        </button>
      </div>
      {pathway && <p className="pathway-description">{pathway.description}</p>}
      {results.length === 0 && <p className="empty-note">Nothing matches. Try a gene symbol, an enzyme name or a metabolite.</p>}
      {[...byPathway].map(([pathwayId, reactions]) => (
        <section key={pathwayId}>
          {!pathway && <h4>{atlas.pathwayById.get(pathwayId)!.name}</h4>}
          {reactions.map((reaction) => (
            <ReactionRow key={reaction.id} reaction={reaction} showLocation={filter.organelleId === null} />
          ))}
        </section>
      ))}
    </div>
  )
}
