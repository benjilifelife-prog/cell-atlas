import { type CSSProperties, useEffect, useState } from 'react'
import { cellCycle } from '../../data/cellcycle'
import { atlas } from '../../data/loader'
import { goToReaction } from '../../scene/navigation'
import { cycleClock, useCycleStore } from '../../scene/views/CycleScene'
import { cdkActivity, cyclinLevels, gates, newCycle, phaseAt, statusOf } from '../../scene/views/cycleModel'
import { useAtlasStore } from '../../state/useAtlasStore'
import { useStudyStore } from '../../state/useStudyStore'
import { useViewStore } from '../../state/useViewStore'
import { SceneLabel } from './SceneLabel'

/** Controls for the cell cycle: what the cell is doing and why, and the conditions to change. */
export function CyclePanel() {
  const { conditions, lesions, playing, toggleCondition, toggleLesion, setPlaying } = useCycleStore()
  const setView = useViewStore((state) => state.setView)
  // The cell moves in the scene; redraw to follow it.
  const [, refresh] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => refresh((n) => n + 1), 150)
    return () => clearInterval(timer)
  }, [])

  const state = cycleClock.state
  const phase = cellCycle.phases.find((candidate) => candidate.id === phaseAt(state.position))!
  const status = statusOf(state, conditions, lesions)
  const gateStates = gates(conditions, lesions)
  const levels = cyclinLevels(state.position, conditions)
  const activity = cdkActivity(state, conditions, lesions)
  const unsafe = Object.values(gateStates).some((gate) => gate.unsafe)
  const tone = status.stoppedAt ? 'is-blocked' : unsafe || status.outcome === 'committed' ? 'is-down' : 'is-up'

  /** Leaves this view for the cell, where the reaction is. */
  const openReaction = (reactionId: string) => {
    setView('cell')
    goToReaction(reactionId)
  }
  const openPerturbation = (perturbationId: string) => {
    setView('cell')
    useStudyStore.getState().setPerturbation(perturbationId)
    useStudyStore.getState().setMode('break')
    if (!useAtlasStore.getState().sidebarOpen) useAtlasStore.getState().toggleSidebar()
  }

  return (
    <>
      <div className="label-layer">
        {cellCycle.phases.map((entry) => (
          <SceneLabel key={entry.id} at={`cycle:${entry.id}`}>
            {`${entry.name} · ${entry.hours} h`}
          </SceneLabel>
        ))}
        {cellCycle.transitions.map((transition) => (
          <SceneLabel key={transition.id} at={`cycle:${transition.id}`}>
            {transition.name}
          </SceneLabel>
        ))}
        <SceneLabel at="cycle:g0">{cellCycle.g0.name}</SceneLabel>
      </div>
      <section className="view-panel" aria-label="Cell cycle control">
        <h2>{state.inG0 ? cellCycle.g0.name : `${phase.name} phase`}</h2>
        <p className="view-intro">{state.inG0 ? cellCycle.g0.description : phase.description}</p>
        <div className={`context-banner ${tone}`}>
          <strong>
            {status.stoppedAt === 'g0'
              ? 'Resting in G0'
              : status.stoppedAt
                ? `Stopped: ${cellCycle.transitions.find((transition) => transition.id === status.stoppedAt)!.name}`
                : unsafe
                  ? 'Cycling, with a safeguard missing'
                  : 'Cycling'}
          </strong>
          <span>{cellCycle.outcomes[status.outcome]}</span>
        </div>
        <div className="timeline">
          <button type="button" className="step-button is-primary" onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            className="step-button"
            onClick={() => {
              cycleClock.state = newCycle()
            }}
          >
            Restart
          </button>
          <span className="lab-note">Divisions so far: {state.divisions}</span>
        </div>

        <div className="lab-group">
          <h3>Change the conditions</h3>
          <div className="lab-choices">
            {cellCycle.conditions.map((condition) => (
              <button key={condition.id} type="button" className={conditions[condition.id] ? 'is-on' : ''} aria-pressed={conditions[condition.id]} title={condition.description} onClick={() => toggleCondition(condition.id)}>
                {condition.name}
              </button>
            ))}
          </div>
          <h3>Break the control system</h3>
          <div className="lab-choices">
            {cellCycle.lesions.map((lesion) => (
              <button key={lesion.id} type="button" className={lesions[lesion.id] ? 'is-on is-drug' : ''} aria-pressed={lesions[lesion.id]} title={lesion.description} onClick={() => toggleLesion(lesion.id)}>
                {lesion.name}
              </button>
            ))}
          </div>
          {cellCycle.lesions
            .filter((lesion) => lesions[lesion.id])
            .map((lesion) => (
              <button key={lesion.id} type="button" className="text-button" onClick={() => openPerturbation(lesion.perturbationId)}>
                See what "{lesion.name.toLowerCase()}" does in the cell →
              </button>
            ))}
        </div>

        <div className="lab-group">
          <h3>Cyclins and their Cdks, now</h3>
          {cellCycle.cyclins.map((cyclin) => (
            <div key={cyclin.id} className="cyclin-row" style={{ '--cyclin': cyclin.color } as CSSProperties} title={cyclin.note}>
              <span>{cyclin.name}</span>
              {/* The pale bar is how much cyclin there is; the solid bar is how much of its Cdk is active. */}
              <span className="cyclin-bar">
                <i style={{ width: `${levels[cyclin.id] * 100}%` }} />
                <b style={{ width: `${activity[cyclin.id] * 100}%` }} />
              </span>
            </div>
          ))}
          <p className="lab-note">Pale: cyclin present. Solid: its Cdk active. The fences inside the ring show the same cyclins round the whole cycle.</p>
        </div>

        <div className="lab-group">
          <h3>The three gates</h3>
          {cellCycle.transitions.map((transition) => {
            const gate = gateStates[transition.id]
            return (
              <div key={transition.id} className="gate-row">
                <strong className={gate.open ? (gate.unsafe ? 'is-unsafe' : 'is-open') : 'is-shut'}>
                  {transition.name}: {gate.open ? (gate.unsafe ? 'open, unsafely' : 'open') : 'shut'}
                </strong>
                <span>{transition.asks}</span>
                <span>{transition.description}</span>
                <button type="button" className="text-button" onClick={() => openReaction(transition.reactionId)}>
                  {transition.driver}: {atlas.reactionById.get(transition.reactionId)!.name} →
                </button>
              </div>
            )
          })}
          <button type="button" className="step-button" onClick={() => setView('mitosis')}>
            Watch M phase in the dividing cell →
          </button>
        </div>
        <p className="lab-note">{cellCycle.note}</p>
      </section>
    </>
  )
}
