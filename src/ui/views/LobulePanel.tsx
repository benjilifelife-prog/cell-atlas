import type { CSSProperties } from 'react'
import { atlas } from '../../data/loader'
import { lobule } from '../../data/lobule'
import { useLobuleStore } from '../../scene/views/LobuleScene'
import { useAtlasStore } from '../../state/useAtlasStore'
import { useViewStore } from '../../state/useViewStore'
import { SceneLabel } from './SceneLabel'

const WHERE = {
  periportal: 'Strongest near the portal triads (zone 1)',
  pericentral: 'Strongest near the central vein (zone 3)',
  'pericentral-rim': 'Only in the cells touching the central vein',
}

/** Chooses which zoned function colours the lobule, and explains it. */
export function LobulePanel() {
  const { functionId, setFunction } = useLobuleStore()
  const setView = useViewStore((state) => state.setView)
  const setFilter = useAtlasStore((state) => state.setFilter)
  const chosen = lobule.functions.find((entry) => entry.id === functionId) ?? lobule.functions[0]
  const pathway = chosen.pathwayId ? atlas.pathwayById.get(chosen.pathwayId) : undefined

  return (
    <>
      <div className="label-layer">
        <SceneLabel at="lobule:central-vein">{lobule.labels.centralVein}</SceneLabel>
        <SceneLabel at="lobule:portal-triad">{lobule.labels.portalTriad}</SceneLabel>
        <SceneLabel at="lobule:periportal">{lobule.labels.periportal}</SceneLabel>
        <SceneLabel at="lobule:pericentral">{lobule.labels.pericentral}</SceneLabel>
        <SceneLabel at="lobule:you">{lobule.labels.you}</SceneLabel>
      </div>
      <section className="view-panel" aria-label="Liver lobule">
        <h2>Zonation</h2>
        <p className="view-intro">{lobule.intro}</p>
        <div className="lab-tabs">
          {lobule.functions.map(({ id, name, color }) => (
            <button key={id} type="button" className={id === chosen.id ? 'is-on' : ''} style={{ '--swatch': color } as CSSProperties} onClick={() => setFunction(id)}>
              <span className="swatch" />
              {name}
            </button>
          ))}
        </div>
        <div className="stage-notes">
          <p>
            <strong style={{ color: chosen.color }}>{WHERE[chosen.profile]}</strong>
            {chosen.description}
          </p>
          {lobule.flows.map((flow) => (
            <p key={flow.id}>
              <strong style={{ color: flow.color }}>{flow.name}</strong>
              {flow.description}
            </p>
          ))}
        </div>
        <div className="view-actions">
          <span className="lab-note">{lobule.note}</span>
          <button
            type="button"
            className="step-button is-primary"
            onClick={() => {
              setFilter({ query: '', organelleId: null, pathwayId: pathway?.id ?? null })
              setView('cell')
            }}
          >
            {pathway ? `See ${pathway.name.toLowerCase()} inside the cell →` : 'Enter the cell →'}
          </button>
        </div>
      </section>
    </>
  )
}
