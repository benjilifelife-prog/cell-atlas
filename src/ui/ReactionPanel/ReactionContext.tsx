import type { Reaction } from '../../data/schema'
import { study } from '../../data/study'
import { useAtlasStore } from '../../state/useAtlasStore'
import { useActivePerturbation, useFlux, useHit, useStudyStore } from '../../state/useStudyStore'

/** How the applied toxin or disease, and the fed or fasted state, bear on this reaction. */
export function ReactionContext({ reaction }: { reaction: Reaction }) {
  const hit = useHit(reaction.id)
  const perturbation = useActivePerturbation()
  const flux = useFlux(reaction.id)
  const state = useStudyStore((s) => s.metabolicState)
  const stateName = study.states.find((entry) => entry.id === state)?.name.toLowerCase()

  return (
    <>
      {hit && perturbation && (
        <div className="context-banner is-blocked">
          <strong>
            {hit === 'blocks' ? 'Blocked' : 'Disrupted'} by {perturbation.name}
          </strong>
          <span>{perturbation.mechanism}</span>
        </div>
      )}
      {flux && flux.flux !== 'same' && (
        <div className={`context-banner is-${flux.flux}`}>
          <strong>
            {flux.flux === 'up' ? '▲ More active' : '▼ Less active'} in the {stateName} state
          </strong>
          <span>{flux.why}</span>
        </div>
      )}
    </>
  )
}

/** The toxins, drugs and diseases that hit this reaction. Choosing one applies it to the cell. */
export function FailureList({ reaction }: { reaction: Reaction }) {
  const setPerturbation = useStudyStore((state) => state.setPerturbation)
  const setMode = useStudyStore((state) => state.setMode)
  const activeId = useStudyStore((state) => state.perturbationId)
  const sidebarOpen = useAtlasStore((state) => state.sidebarOpen)
  const toggleSidebar = useAtlasStore((state) => state.toggleSidebar)
  const related = study.perturbationsOf(reaction.id)
  if (related.length === 0) return null

  return (
    <section className="failure-list">
      <h3>When this step fails</h3>
      {related.map((perturbation) => (
        <button
          key={perturbation.id}
          type="button"
          className={perturbation.id === activeId ? 'is-on' : ''}
          onClick={() => {
            setPerturbation(perturbation.id)
            setMode('break')
            if (!sidebarOpen) toggleSidebar()
          }}
        >
          <strong>{perturbation.name}</strong>
          <span>{perturbation.kind === 'disease' ? 'Inherited disease' : perturbation.kind === 'drug' ? 'Drug' : 'Toxin'}</span>
        </button>
      ))}
    </section>
  )
}
