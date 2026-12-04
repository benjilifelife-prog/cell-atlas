import type { CSSProperties } from 'react'
import { emCell, emManifest } from '../../data/em'
import { useEmStore } from '../../scene/views/EmCellScene'
import { SceneLabel } from './SceneLabel'

const { planes } = emManifest.slices

/** A measured value as it should be read: percentages as such, large numbers with separators. */
function format(value: number, unit: string): string {
  if (unit === '%') return `${Math.round(value * 100)}%`
  return `${value.toLocaleString()}${unit ? ` ${unit}` : ''}`
}

/** What the real cell is, what was measured in it, which structures to show, and where to cut it. */
export function EmPanel() {
  const { layers, slice, cut, toggleLayer, set } = useEmStore()
  const shown = slice ?? Math.floor(planes.length / 2)

  return (
    <>
      <div className="label-layer">
        {layers.nuclei && <SceneLabel at="em:nucleus">{emCell.labels.nucleus}</SceneLabel>}
        {layers.nuclei && emManifest.nucleusCentres.length > 1 && <SceneLabel at="em:secondNucleus">{emCell.labels.secondNucleus}</SceneLabel>}
        {layers.sinusoid && <SceneLabel at="em:sinusoid">{emCell.labels.sinusoid}</SceneLabel>}
      </div>
      <section className="view-panel" aria-label={emCell.name}>
        <h2>{emCell.name}</h2>
        <p className="view-intro">{emCell.summary}</p>

        <div className="lab-group">
          <h3>Show</h3>
          <div className="stain-list">
            {emCell.layers.map((layer) => (
              <button
                key={layer.id}
                type="button"
                className={layers[layer.id] ? 'stain is-on' : 'stain'}
                style={{ '--stain': layer.color } as CSSProperties}
                aria-pressed={layers[layer.id]}
                title={layer.description}
                onClick={() => toggleLayer(layer.id)}
              >
                <strong>{layer.name}</strong>
              </button>
            ))}
          </div>
        </div>

        <div className="lab-group">
          <h3>The micrograph</h3>
          <label className="toolbar-toggle">
            <input type="checkbox" checked={slice !== null} onChange={(event) => set({ slice: event.target.checked ? shown : null })} />
            Show the electron micrograph
          </label>
          <label className="lab-slider">
            <span>
              Section
              <output>
                {planes[shown].height > 0 ? '+' : ''}
                {planes[shown].height} µm from the centre
              </output>
            </span>
            <input
              type="range"
              min={0}
              max={planes.length - 1}
              step={1}
              value={shown}
              disabled={slice === null}
              aria-label="Height of the micrograph section"
              onChange={(event) => set({ slice: Number(event.target.value) })}
            />
          </label>
          <label className="toolbar-toggle">
            <input type="checkbox" checked={cut} disabled={slice === null} onChange={(event) => set({ cut: event.target.checked })} />
            Cut the cell open at the section
          </label>
          <p className="lab-note">{emCell.micrograph}</p>
        </div>

        <div className="lab-group">
          <h3>Measured in this cell</h3>
          <dl className="measure-list">
            {emCell.comparisons.map(({ measure, label, unit, note }) => (
              <div key={measure}>
                <dt>{label}</dt>
                <dd>
                  <strong>{format(emManifest.measured[measure] as number, unit)}</strong>
                  {note && <span>{note}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lab-group">
          <h3>Read this before trusting it</h3>
          <ul className="lab-points">
            {emCell.caveats.map((caveat) => (
              <li key={caveat}>{caveat}</li>
            ))}
          </ul>
        </div>

        <div className="lab-group">
          <h3>Where it comes from</h3>
          <p className="lab-note is-bright">{emCell.sample}</p>
          <p className="lab-note">{emCell.credits}</p>
          <p className="lab-note">
            Licence: {emCell.license}.{' '}
            {emCell.links.map(({ label, url }, i) => (
              <span key={url}>
                {i > 0 && ' · '}
                <a href={url} target="_blank" rel="noreferrer">
                  {label}
                </a>
              </span>
            ))}
            {!emCell.verified && ' · description not yet verified'}
          </p>
        </div>
      </section>
    </>
  )
}
