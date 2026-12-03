import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { structureIndex } from '../data/structures'
import { type Control, type Drug, lab, type LabScene } from '../labs/labData'
import { labReadout, useLabStore } from '../labs/useLabStore'
import { MOTOR_SLOWDOWN } from '../scene/labs/MotorLab'
import { ligandAnchorKey } from '../scene/labs/StructureLab'
import { useStructure } from '../scene/structures/useStructure'
import { useAtlasStore } from '../state/useAtlasStore'
import { useBottomInset } from './useBottomInset'
import { SceneLabel } from './views/SceneLabel'

const SCENES: LabScene[] = ['microtubule', 'actin', 'motors', 'structures']
const headingOf = (scene: LabScene) => (scene === 'structures' ? structureIndex : lab[scene])
const REFRESH_MS = 200

interface SliderProps {
  control: Control
  value: number
  onChange: (value: number) => void
  /** Spread the range evenly over orders of magnitude, for concentrations. */
  logarithmic?: boolean
}

function Slider({ control, value, onChange, logarithmic = false }: SliderProps) {
  const toSlider = (v: number) => (logarithmic ? Math.log10(v) : v)
  const fromSlider = (v: number) => (logarithmic ? Math.round(10 ** v) : v)
  return (
    <label className="lab-slider">
      <span>
        {control.label}
        <output>
          {value} {control.unit}
        </output>
      </span>
      <input
        type="range"
        min={toSlider(control.min)}
        max={toSlider(control.max)}
        step={logarithmic ? 0.01 : control.step}
        value={toSlider(value)}
        onChange={(event) => onChange(fromSlider(Number(event.target.value)))}
      />
    </label>
  )
}

interface DrugPickerProps {
  drugs: Drug[]
  selected: string | null
  onSelect: (id: string | null) => void
}

/** Add one drug to the experiment, or none. Shows what the chosen drug does. */
function DrugPicker({ drugs, selected, onSelect }: DrugPickerProps) {
  const chosen = drugs.find((drug) => drug.id === selected)
  return (
    <div className="lab-group">
      <h3>Add a drug</h3>
      <div className="lab-choices">
        <button type="button" className={selected === null ? 'is-on' : ''} onClick={() => onSelect(null)}>
          None
        </button>
        {drugs.map((drug) => (
          <button key={drug.id} type="button" className={selected === drug.id ? 'is-on is-drug' : ''} onClick={() => onSelect(drug.id)}>
            {drug.name}
          </button>
        ))}
      </div>
      {chosen && <p className="lab-note">{chosen.description}</p>}
    </div>
  )
}

function Legend({ entries }: { entries: { color: string; label: string }[] }) {
  return (
    <ul className="lab-legend">
      {entries.map(({ color, label }) => (
        <li key={label}>
          <span style={{ background: color }} />
          {label}
        </li>
      ))}
    </ul>
  )
}

function Readout({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="lab-readout">
      <strong>{children}</strong>
      <span>{label}</span>
    </div>
  )
}

/** Length of one microtubule over the last half minute: the saw-tooth of dynamic instability. */
function LengthTrace() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!canvas.current || !ctx) return
    const { width, height } = canvas.current
    ctx.clearRect(0, 0, width, height)
    ctx.strokeStyle = '#b8ff5c'
    ctx.lineWidth = 2
    ctx.beginPath()
    labReadout.lengthTrace.forEach((length, i) => {
      const x = (i / 300) * width
      const y = height - 3 - length * (height - 6)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
  })
  return <canvas ref={canvas} className="lab-trace" width={300} height={56} aria-label="Length of one microtubule over time" />
}

function MicrotubuleControls() {
  const { tubulin, hydrolysis, microtubuleDrug, set } = useLabStore()
  const { controls, drugs, legend } = lab.microtubule
  const { meanLength, growing, catastrophesPerMinute } = labReadout.microtubule
  return (
    <>
      <div className="lab-group">
        <Slider control={controls.tubulin} value={tubulin} onChange={(value) => set({ tubulin: value })} />
        <Slider control={controls.hydrolysis} value={hydrolysis} onChange={(value) => set({ hydrolysis: value })} />
        <Legend entries={legend} />
      </div>
      <DrugPicker drugs={drugs} selected={microtubuleDrug} onSelect={(id) => set({ microtubuleDrug: id })} />
      <div className="lab-group">
        <h3>Measured</h3>
        <div className="lab-readouts">
          <Readout label="mean length">{meanLength.toFixed(0)} nm</Readout>
          <Readout label="growing">{(growing * 100).toFixed(0)}%</Readout>
          <Readout label="catastrophes / min each">{catastrophesPerMinute.toFixed(1)}</Readout>
        </div>
        <LengthTrace />
      </div>
    </>
  )
}

function ActinControls() {
  const { actin, regulators, actinDrug, set, toggleRegulator } = useLabStore()
  const { controls, drugs, legend } = lab.actin
  const { edgeSpeed, filaments, freeMonomers } = labReadout.actin
  return (
    <>
      <div className="lab-group">
        <Slider control={controls.actin} value={actin} onChange={(value) => set({ actin: value })} />
        <div className="lab-choices">
          {lab.actin.regulators.map((regulator) => (
            <button
              key={regulator.id}
              type="button"
              className={regulators[regulator.id] ? 'is-on' : ''}
              title={regulator.description}
              onClick={() => toggleRegulator(regulator.id)}
            >
              {regulator.name}
            </button>
          ))}
        </div>
        <Legend entries={legend} />
      </div>
      <DrugPicker drugs={drugs} selected={actinDrug} onSelect={(id) => set({ actinDrug: id })} />
      <div className="lab-group">
        <h3>Measured</h3>
        <div className="lab-readouts">
          <Readout label="edge advancing">{edgeSpeed.toFixed(0)} nm/s</Readout>
          <Readout label="filaments">{filaments}</Readout>
          <Readout label="monomers free">{(freeMonomers * 100).toFixed(0)}%</Readout>
        </div>
      </div>
    </>
  )
}

function MotorControls() {
  const { atp, analogue, set } = useLabStore()
  const { controls, analogue: analogueInfo, motors } = lab.motors
  return (
    <>
      <div className="lab-group">
        <Slider control={controls.atp} value={atp} onChange={(value) => set({ atp: value })} logarithmic />
        <div className="lab-choices">
          <button type="button" className={analogue ? 'is-on is-drug' : ''} onClick={() => set({ analogue: !analogue })}>
            {analogueInfo.name}
          </button>
        </div>
        <p className="lab-note">{analogue ? analogueInfo.description : `Shown ${MOTOR_SLOWDOWN} times slower than life.`}</p>
      </div>
      {motors.map((motor) => {
        const readout = labReadout.motors[motor.id]
        return (
          <div key={motor.id} className="lab-group lab-motor">
            <h3 style={{ color: motor.color }}>
              {motor.name} · {motor.stepNm.join('–')} nm steps
            </h3>
            <p className="lab-note">
              Toward the {motor.towards} · {(readout?.speed ?? 0).toFixed(0)} nm/s
            </p>
            <ol className="lab-cycle">
              {motor.cycle.map((stage, i) => (
                <li key={i} className={readout?.stage === i ? 'is-now' : ''}>
                  {stage}
                </li>
              ))}
            </ol>
          </div>
        )
      })}
    </>
  )
}

/** Chooses a real structure, says where it comes from and what to look for, and how to draw it. */
function StructureControls() {
  const { structureId, representation, set } = useLabStore()
  const entry = structureIndex.structures.find((candidate) => candidate.id === structureId) ?? structureIndex.structures[0]
  const source = useStructure(entry.id)?.source

  return (
    <>
      <div className="lab-group">
        <div className="lab-choices">
          {structureIndex.structures.map(({ id, name }) => (
            <button key={id} type="button" className={id === entry.id ? 'is-on' : ''} onClick={() => set({ structureId: id })}>
              {name}
            </button>
          ))}
        </div>
        <div className="lab-choices" role="group" aria-label="How the structure is drawn">
          <button type="button" className={representation === 'atoms' ? 'is-on' : ''} onClick={() => set({ representation: 'atoms' })}>
            All atoms
          </button>
          <button type="button" className={representation === 'backbone' ? 'is-on' : ''} onClick={() => set({ representation: 'backbone' })}>
            Backbone, to see inside
          </button>
        </div>
        <ul className="lab-legend">
          {entry.chains.map(({ label, color }) => (
            <li key={label}>
              <span style={{ background: color } as CSSProperties} />
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div className="lab-group">
        <h3>
          PDB {entry.id}
          {source && ` · ${source.method}${source.resolutionAngstrom ? `, ${source.resolutionAngstrom} Å` : ''}`}
        </h3>
        <p className="lab-note is-bright">{entry.summary}</p>
        {source && (
          <p className="lab-note">
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.title}
            </a>
            {source.journal && ` · ${source.journal} ${source.year ?? ''}`}
            {source.doi && (
              <>
                {' · '}
                <a href={`https://doi.org/${source.doi}`} target="_blank" rel="noreferrer">
                  paper
                </a>
              </>
            )}
            {!entry.verified && ' · description not yet verified'}
          </p>
        )}
      </div>
      <div className="lab-group">
        <h3>What to look for</h3>
        <ul className="lab-points">
          {entry.lookFor.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>
    </>
  )
}

/**
 * The bench for the cytoskeleton lab, shown while the cytoskeleton is focused: choose an
 * experiment, set its conditions, add a drug and read the measurements.
 */
export function LabPanel() {
  const open = useAtlasStore((state) => state.focus?.organelleId === 'cytoskeleton')
  const besideReaction = useAtlasStore((state) => state.selectedReactionId !== null)
  const scene = useLabStore((state) => state.scene)
  const set = useLabStore((state) => state.set)
  const structureId = useLabStore((state) => state.structureId)
  // The measurements change every frame; redraw them a few times a second.
  const [, refresh] = useState(0)
  useEffect(() => {
    if (!open) return
    const timer = setInterval(() => refresh((n) => n + 1), REFRESH_MS)
    return () => clearInterval(timer)
  }, [open])
  const panel = useRef<HTMLElement>(null)
  useBottomInset(panel, open)
  if (!open) return null

  const structure = structureIndex.structures.find((entry) => entry.id === structureId)

  return (
    <>
      {scene === 'structures' && (
        <div className="label-layer">
          {structure?.ligands.map(({ id, label }) => (
            <SceneLabel key={`${structure.id}:${id}`} at={ligandAnchorKey(id)}>
              {label}
            </SceneLabel>
          ))}
        </div>
      )}
      <section ref={panel} className={besideReaction ? 'lab-panel is-narrow' : 'lab-panel'} aria-label="Cytoskeleton lab">
        <header>
          <div className="lab-tabs" role="tablist">
            {SCENES.map((id) => (
              <button key={id} type="button" role="tab" aria-selected={scene === id} className={scene === id ? 'is-on' : ''} onClick={() => set({ scene: id })}>
                {headingOf(id).title}
              </button>
            ))}
          </div>
          <p>{headingOf(scene).intro}</p>
        </header>
        <div className="lab-bench">
          {scene === 'microtubule' && <MicrotubuleControls />}
          {scene === 'actin' && <ActinControls />}
          {scene === 'motors' && <MotorControls />}
          {scene === 'structures' && <StructureControls />}
        </div>
      </section>
    </>
  )
}
