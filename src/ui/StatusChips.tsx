import { study } from '../data/study'
import { useActivePerturbation, useStudyStore } from '../state/useStudyStore'

/**
 * Reminders of what has been done to the cell: the applied toxin or disease, and the fed
 * or fasted state. Each explains why markers have changed colour or size, and clears with a click.
 */
export function StatusChips() {
  const perturbation = useActivePerturbation()
  const stateId = useStudyStore((state) => state.metabolicState)
  const setPerturbation = useStudyStore((state) => state.setPerturbation)
  const setMetabolicState = useStudyStore((state) => state.setMetabolicState)
  const metabolic = study.states.find((state) => state.id === stateId)
  if (!perturbation && !metabolic) return null

  return (
    <div className="status-chips">
      {perturbation && (
        <button type="button" className="status-chip is-blocked" title="Restore the cell" onClick={() => setPerturbation(null)}>
          <strong>{perturbation.name}</strong> applied <span aria-hidden="true">×</span>
        </button>
      )}
      {metabolic && (
        <button type="button" className="status-chip" title={metabolic.description} onClick={() => setMetabolicState(null)}>
          <strong>{metabolic.name}</strong> · {metabolic.signal.toLowerCase()} <span aria-hidden="true">×</span>
        </button>
      )}
    </div>
  )
}
