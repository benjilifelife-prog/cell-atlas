import { study } from '../../data/study'
import { visitStop } from '../../scene/navigation'
import { useStudyStore } from '../../state/useStudyStore'
import { StopList } from '../StopList'

/** Guided journeys: follow one molecule from place to place, with a line of narration at each stop. */
export function JourneyBrowser() {
  const at = useStudyStore((state) => state.journey)
  const setJourney = useStudyStore((state) => state.setJourney)
  const journey = at ? study.journeyById.get(at.id) : undefined

  const goTo = (id: string, index: number) => {
    setJourney({ id, index })
    visitStop(study.journeyById.get(id)!.stops[index])
  }

  if (!journey || !at) {
    return (
      <div className="study-list">
        <h3>Follow one molecule</h3>
        {study.journeys.map(({ id, name, description, stops }) => (
          <button key={id} type="button" className="study-row" onClick={() => goTo(id, 0)}>
            <strong>{name}</strong>
            <span>
              {description} · {stops.length} stops
            </span>
          </button>
        ))}
      </div>
    )
  }

  const last = journey.stops.length - 1
  return (
    <div className="study-card">
      <button type="button" className="back-link" onClick={() => setJourney(null)}>
        ← All journeys
      </button>
      <h2>{journey.name}</h2>
      <p>{journey.description}</p>
      <StopList stops={journey.stops} current={at.index} onVisit={(index) => setJourney({ id: journey.id, index })} />
      <nav className="study-steps">
        <button type="button" className="step-button" disabled={at.index === 0} onClick={() => goTo(journey.id, at.index - 1)}>
          ← Back
        </button>
        <span>
          {at.index + 1} of {journey.stops.length}
        </span>
        <button type="button" className="step-button is-primary" disabled={at.index === last} onClick={() => goTo(journey.id, at.index + 1)}>
          Next →
        </button>
      </nav>
    </div>
  )
}
