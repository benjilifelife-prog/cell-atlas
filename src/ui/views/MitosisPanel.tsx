import { useEffect, useState } from 'react'
import { mitosis, stageAt, stageStart } from '../../data/mitosis'
import { mitosisClock, useMitosisStore } from '../../scene/views/MitosisScene'
import { SceneLabel } from './SceneLabel'

/** Timeline for the dividing cell: play, pause or drag through the stages, and read what each one does. */
export function MitosisPanel() {
  const { playing, fails, set } = useMitosisStore()
  // The timeline advances in the scene; redraw to follow it.
  const [, refresh] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => refresh((n) => n + 1), 100)
    return () => clearInterval(timer)
  }, [])

  const t = mitosisClock.t
  const stage = stageAt(t)
  const failing = fails && stage.id === 'cytokinesis'
  const jump = (to: number) => {
    mitosisClock.t = to
    refresh((n) => n + 1)
  }

  return (
    <>
      <div className="label-layer">
        <SceneLabel at="mitosis:pole">Centrosome (spindle pole)</SceneLabel>
        {t > stageStart('prophase') + 0.06 && <SceneLabel at="mitosis:chromosomes">Sister chromatids</SceneLabel>}
        {mitosisClock.ring > 0.15 && <SceneLabel at="mitosis:ring">Contractile ring: actin and myosin II</SceneLabel>}
      </div>
      <section className="view-panel" aria-label="Mitosis">
        <h2>{stage.name}</h2>
        <div className="timeline">
          <button
            type="button"
            className="step-button is-primary"
            onClick={() => {
              if (t >= 1) mitosisClock.t = 0
              set({ playing: !playing })
            }}
          >
            {playing ? 'Pause' : t >= 1 ? 'Replay' : 'Play'}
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
          <label className="toolbar-toggle" title={mitosis.failure.summary}>
            <input type="checkbox" checked={fails} onChange={(event) => set({ fails: event.target.checked })} />
            {mitosis.failure.name}
          </label>
        </div>
        <div className="lab-tabs">
          {mitosis.stages.map(({ id, name }) => (
            <button key={id} type="button" className={stage.id === id ? 'is-on' : ''} onClick={() => jump(stageStart(id) + 0.001)}>
              {name}
            </button>
          ))}
        </div>
        <div className="stage-notes">
          <p>{failing ? mitosis.failure.summary : stage.summary}</p>
          <p>
            <strong className="is-microtubule">Microtubules</strong> {stage.microtubules}
          </p>
          <p>
            <strong className="is-actin">Actin</strong> {failing ? mitosis.failure.actin : stage.actin}
          </p>
        </div>
        <p className="lab-note">{mitosis.note}</p>
      </section>
    </>
  )
}
