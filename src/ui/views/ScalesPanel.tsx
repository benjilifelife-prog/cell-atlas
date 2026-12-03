import { useEffect, useState } from 'react'
import { formatLength, NARROWEST, nearestStop, roundLength, scales, WIDEST } from '../../data/scales'
import { CAMERA_FOV } from '../../scene/cellLayout'
import { fieldOfView, scalesClock, VIEW_UNITS } from '../../scene/views/ScalesScene'
import { SceneLabel } from './SceneLabel'

// Each label is shown while the field of view (in nanometres) is within its range.
const LABEL_RANGES: Record<string, [number, number]> = {
  nucleus: [7000, Infinity],
  mitochondrion: [900, 9000],
  microtubule: [45, 9000],
  vesicle: [160, 1500],
  ribosome: [90, 1500],
  actin: [110, 1500],
  alpha: [0, 45],
  beta: [0, 45],
  nextAlpha: [6, 45],
  gtp: [8, 45],
  guanine: [0, 8],
  ribose: [0, 8],
  phosphates: [0, 8],
  magnesium: [0, 8],
}
// Distance from the camera to the centre of the scene, in scene units.
const CAMERA_DISTANCE = 33

/** Controls and commentary for the zoom from a whole cell to one molecule, with a scale bar. */
export function ScalesPanel() {
  // The zoom advances in the scene; redraw to follow it.
  const [, refresh] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => refresh((n) => n + 1), 100)
    return () => clearInterval(timer)
  }, [])

  const width = fieldOfView()
  const stop = nearestStop(Math.exp(scalesClock.target))
  // How many nanometres one pixel covers at the centre of the view.
  const unitsPerPixel = (2 * CAMERA_DISTANCE * Math.tan((CAMERA_FOV * Math.PI) / 360)) / window.innerHeight
  const nmPerPixel = (unitsPerPixel * width) / VIEW_UNITS
  const bar = roundLength(nmPerPixel * 160)

  return (
    <>
      <div className="label-layer">
        {Object.entries(LABEL_RANGES).map(
          ([key, [from, to]]) =>
            width > from &&
            width <= to && (
              <SceneLabel key={key} at={`scales:${key}`}>
                {scales.labels[key]}
              </SceneLabel>
            ),
        )}
      </div>
      <div className="scale-bar" aria-label={`Scale bar: ${formatLength(bar)}`}>
        <span style={{ width: bar / nmPerPixel }} />
        {formatLength(bar)}
      </div>
      <section className="view-panel" aria-label="Powers of ten">
        <h2>{stop.name}</h2>
        <p className="study-kind">{stop.size}</p>
        <p className="view-intro">{stop.description}</p>
        <label className="lab-slider">
          <span>
            Field of view
            <output>{formatLength(width)}</output>
          </span>
          <input
            type="range"
            // Dragging right zooms in.
            min={-Math.log(WIDEST)}
            max={-Math.log(NARROWEST)}
            step={0.01}
            value={-scalesClock.target}
            aria-label="Zoom"
            onChange={(event) => {
              scalesClock.target = -Number(event.target.value)
              refresh((n) => n + 1)
            }}
          />
        </label>
        <div className="study-list">
          {scales.stops.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={entry.id === stop.id ? 'study-row is-on' : 'study-row'}
              onClick={() => {
                scalesClock.target = Math.log(entry.widthNm)
                refresh((n) => n + 1)
              }}
            >
              <strong>{entry.name}</strong>
              <span>{entry.size}</span>
            </button>
          ))}
        </div>
        <p className="lab-note">Scroll to zoom, drag to turn. {scales.note}</p>
      </section>
    </>
  )
}
