import { formatLength, roundLength } from '../../data/scales'
import { CAMERA_FOV } from '../../scene/cellLayout'
import { CAMERA_DISTANCE, VIEW_UNITS } from '../../scene/views/worldZoom'

/** A length marker for a view whose field of view is `fieldNm` nanometres wide. */
export function ScaleBar({ fieldNm }: { fieldNm: number }) {
  // How many nanometres one pixel covers at the centre of the view.
  const unitsPerPixel = (2 * CAMERA_DISTANCE * Math.tan((CAMERA_FOV * Math.PI) / 360)) / window.innerHeight
  const nmPerPixel = (unitsPerPixel * fieldNm) / VIEW_UNITS
  const bar = roundLength(nmPerPixel * 160)
  return (
    <div className="scale-bar" aria-label={`Scale bar: ${formatLength(bar)}`}>
      <span style={{ width: bar / nmPerPixel }} />
      {formatLength(bar)}
    </div>
  )
}
