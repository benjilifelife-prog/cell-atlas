import { type CSSProperties, useEffect, useState } from 'react'
import { atlas } from '../../data/loader'
import { mitosis, stageAt, stageStart } from '../../data/mitosis'
import { goToReaction } from '../../scene/navigation'
import { mitosisClock, useMitosisStore } from '../../scene/views/MitosisScene'
import { mitosisAt, type MitosisState, timeLimit } from '../../scene/views/mitosisModel'
import { useViewStore } from '../../state/useViewStore'
import { SceneLabel } from './SceneLabel'

/** Mean distance from a kinetochore to the pole it faces, and the distance between the poles. */
function spindleLengths(state: MitosisState) {
  const toPole = state.chromatids.reduce((sum, chromatid, i) => sum + chromatid.kinetochore.distanceTo(state.poles[i % 2]), 0) / state.chromatids.length
  return { toPole, poleToPole: state.poles[0].distanceTo(state.poles[1]) }
}
const AT_METAPHASE = spindleLengths(mitosisAt(stageStart('anaphase')))
const AT_TELOPHASE = spindleLengths(mitosisAt(stageStart('telophase')))

/** Timeline for the dividing cell: play, pause or drag through the stages, and read what each one does. */
export function MitosisPanel() {
  const { playing, fails, experiment, set } = useMitosisStore()
  const setView = useViewStore((state) => state.setView)
  // The timeline advances in the scene; redraw to follow it.
  const [, refresh] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => refresh((n) => n + 1), 100)
    return () => clearInterval(timer)
  }, [])

  const limit = timeLimit({ experiment })
  const t = Math.min(mitosisClock.t, limit)
  const stage = stageAt(t)
  const failing = fails && stage.id === 'cytokinesis'
  const broken = mitosis.experiments.find((candidate) => candidate.id === experiment)
  const arrested = broken !== undefined && t >= limit
  const jump = (to: number) => {
    mitosisClock.t = Math.min(to, limit)
    refresh((n) => n + 1)
  }
  /** Leaves this view for the cell, where the reaction is. */
  const openReaction = (reactionId: string) => {
    setView('cell')
    goToReaction(reactionId)
  }
  // In anaphase, how far each of its two movements has gone.
  const lengths = stage.id === 'anaphase' ? spindleLengths(mitosisAt(t, { fails, experiment })) : undefined

  return (
    <>
      <div className="label-layer">
        <SceneLabel at="mitosis:pole">Centrosome (spindle pole)</SceneLabel>
        {t > stageStart('prophase') + 0.06 && <SceneLabel at="mitosis:chromosomes">Sister chromatids</SceneLabel>}
        {mitosisClock.ring > 0.15 && <SceneLabel at="mitosis:ring">Contractile ring: actin and myosin II</SceneLabel>}
        {mitosisClock.unattached && <SceneLabel at="mitosis:unattached">Unattached kinetochore</SceneLabel>}
      </div>
      <section className="view-panel" aria-label="Mitosis">
        <h2>{stage.name}</h2>
        <div className="timeline">
          <button
            type="button"
            className="step-button is-primary"
            onClick={() => {
              if (t >= limit) mitosisClock.t = 0
              set({ playing: !playing })
            }}
          >
            {playing && !arrested ? 'Pause' : t >= limit ? 'Replay' : 'Play'}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={t}
            aria-label="Position in the cell cycle"
            onChange={(event) => {
              set({ playing: false })
              jump(Number(event.target.value))
            }}
          />
        </div>
        <div className="lab-tabs">
          {mitosis.stages.map(({ id, name }) => (
            <button key={id} type="button" className={stage.id === id ? 'is-on' : ''} disabled={stageStart(id) > limit} onClick={() => jump(stageStart(id) + 0.001)}>
              {name}
            </button>
          ))}
        </div>
        <div className="lab-group">
          <h3>Break it</h3>
          <div className="lab-choices">
            {mitosis.experiments.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className={experiment === entry.id ? 'is-on is-drug' : ''}
                aria-pressed={experiment === entry.id}
                title={entry.summary}
                onClick={() => {
                  // Start again from interphase, so that the fault is there from the beginning.
                  if (experiment !== entry.id) mitosisClock.t = 0
                  set({ experiment: experiment === entry.id ? null : entry.id, playing: true })
                }}
              >
                {entry.name}
              </button>
            ))}
            <button type="button" className={fails ? 'is-on is-drug' : ''} aria-pressed={fails} title={mitosis.failure.summary} onClick={() => set({ fails: !fails })}>
              {mitosis.failure.name}
            </button>
          </div>
          {broken && <p className="view-intro">{broken.summary}</p>}
          {broken && (
            <button type="button" className="text-button" onClick={() => openReaction(broken.reactionId)}>
              {atlas.reactionById.get(broken.reactionId)!.name} →
            </button>
          )}
        </div>
        {arrested && (
          <div className="context-banner is-blocked">
            <strong>Held in metaphase</strong>
            <span>{broken.arrest}</span>
          </div>
        )}
        <div className="stage-notes">
          <p>{failing ? mitosis.failure.summary : stage.summary}</p>
          <p>
            <strong className="is-microtubule">Microtubules</strong> {stage.microtubules}
          </p>
          <p>
            <strong className="is-actin">Actin</strong> {failing ? mitosis.failure.actin : stage.actin}
          </p>
        </div>
        {lengths && (
          <div className="lab-group">
            <h3>Two movements at once</h3>
            <div className="cyclin-row" style={{ '--cyclin': mitosis.microtubuleKinds[0].color } as CSSProperties}>
              <span>A: chromatid to pole</span>
              <span className="cyclin-bar">
                <b style={{ width: `${(lengths.toPole / AT_METAPHASE.toPole) * 100}%` }} />
              </span>
            </div>
            <div className="cyclin-row" style={{ '--cyclin': mitosis.microtubuleKinds[1].color } as CSSProperties}>
              <span>B: pole to pole</span>
              <span className="cyclin-bar">
                <b style={{ width: `${(lengths.poleToPole / AT_TELOPHASE.poleToPole) * 100}%` }} />
              </span>
            </div>
          </div>
        )}

        <div className="lab-group">
          <h3>Microtubules of the spindle</h3>
          <ul className="kind-list">
            {mitosis.microtubuleKinds.map((kind) => (
              <li key={kind.id}>
                <span style={{ background: kind.color } as CSSProperties} />
                <strong>{kind.name}</strong> {kind.role}
              </li>
            ))}
          </ul>
        </div>

        <div className="lab-group">
          <h3>Machines at work in {stage.name.toLowerCase()}</h3>
          {stage.machines.map((reactionId) => (
            <button key={reactionId} type="button" className="text-button" onClick={() => openReaction(reactionId)}>
              {atlas.reactionById.get(reactionId)!.name} →
            </button>
          ))}
        </div>

        <p className="lab-note">{mitosis.note}</p>
      </section>
    </>
  )
}
