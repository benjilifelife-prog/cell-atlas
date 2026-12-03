import type { CSSProperties } from 'react'
import { viewData } from '../../data/views'
import { useViewStore } from '../../state/useViewStore'

/** The stains to switch on and off in microscope mode, and the confocal section control. */
export function MicroscopePanel() {
  const { microscope, channels, section, toggleChannel, setSection, setMicroscope } = useViewStore()
  if (!microscope) return null
  const lit = viewData.stains.filter((stain) => channels[stain.id])

  return (
    <section className="microscope-panel" aria-label="Fluorescence microscope">
      <header>
        <h3>Fluorescence microscope</h3>
        <button type="button" className="text-button" onClick={() => setMicroscope(false)}>
          Back to the model
        </button>
      </header>
      <div className="stain-list">
        {viewData.stains.map((stain) => (
          <button
            key={stain.id}
            type="button"
            className={channels[stain.id] ? 'stain is-on' : 'stain'}
            style={{ '--stain': stain.color } as CSSProperties}
            aria-pressed={channels[stain.id]}
            title={stain.note}
            onClick={() => toggleChannel(stain.id)}
          >
            <strong>{stain.name}</strong>
            <span>{stain.binds}</span>
          </button>
        ))}
      </div>
      <div className="section-control">
        <label className="toolbar-toggle">
          <input type="checkbox" checked={section !== null} onChange={(event) => setSection(event.target.checked ? 0 : null)} />
          Confocal section
        </label>
        <input
          type="range"
          min={-1}
          max={1}
          step={0.01}
          value={section ?? 0}
          disabled={section === null}
          aria-label="Depth of the optical section"
          onChange={(event) => setSection(Number(event.target.value))}
        />
        <span>
          {section === null
            ? 'Widefield: every depth of the cell at once.'
            : 'One thin slice in focus. Drag to move it through the cell; orbit to tilt it.'}
        </span>
      </div>
      {lit.length > 0 && <p className="lab-note">{lit.at(-1)!.name}: {lit.at(-1)!.note}</p>}
    </section>
  )
}
