import { atlas } from '../data/loader'
import type { Stop } from '../data/study'
import { visitStop } from '../scene/navigation'

/** Where a stop is, in words: the reaction and its organelle, or the organelle alone. */
function placeOf(stop: Stop): { name: string; organelle: string } {
  const reaction = stop.reactionId ? atlas.reactionById.get(stop.reactionId)! : undefined
  const organelle = atlas.organelleById.get(reaction?.organelle ?? stop.organelle!)!.name
  return { name: reaction?.name ?? organelle, organelle }
}

interface StopListProps {
  stops: Stop[]
  /** The stop the reader is at, if they are stepping through. */
  current?: number
  /** Called with the stop's index when it is chosen. */
  onVisit?: (index: number) => void
}

/**
 * A numbered sequence of places in the cell, each with a line of explanation: the stops
 * of a journey, or the consequences of a toxin. Choosing one flies there.
 */
export function StopList({ stops, current, onVisit }: StopListProps) {
  return (
    <ol className="stop-list">
      {stops.map((stop, i) => {
        const { name, organelle } = placeOf(stop)
        const state = current === undefined ? '' : i === current ? 'is-current' : i < current ? 'is-past' : 'is-ahead'
        return (
          <li key={i} className={state}>
            <button
              type="button"
              onClick={() => {
                visitStop(stop)
                onVisit?.(i)
              }}
            >
              <span className="stop-number">{i + 1}</span>
              <span className="stop-body">
                <span className="stop-place">
                  {name}
                  {name !== organelle && <em>{organelle}</em>}
                </span>
                {/* While stepping through, only the current stop is spelled out. */}
                {(current === undefined || i === current) && <span className="stop-text">{stop.text}</span>}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
