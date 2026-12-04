import { study } from '../data/study'
import { useAtlasStore } from '../state/useAtlasStore'
import { reviewItems } from '../data/review'
import { useReviewStore } from '../state/useReviewStore'
import { useStudyStore } from '../state/useStudyStore'
import { useViewStore } from '../state/useViewStore'
import { viewData } from '../data/views'

export function Toolbar() {
  const showLabels = useAtlasStore((state) => state.showLabels)
  const toggleLabels = useAtlasStore((state) => state.toggleLabels)
  const motion = useAtlasStore((state) => state.motion)
  const toggleMotion = useAtlasStore((state) => state.toggleMotion)
  const lowQuality = useAtlasStore((state) => state.quality === 'low')
  const setQuality = useAtlasStore((state) => state.setQuality)
  const focused = useAtlasStore((state) => state.focus !== null)
  const metabolicState = useStudyStore((state) => state.metabolicState)
  const setMetabolicState = useStudyStore((state) => state.setMetabolicState)
  const { view, riding, microscope, setRiding, setMicroscope } = useViewStore()
  const inCell = view === 'cell'
  const reviewing = useReviewStore((state) => state.open)
  const setReviewing = useReviewStore((state) => state.setOpen)
  useReviewStore((state) => state.version)
  const unverified = reviewItems.filter((item) => !item.entry.verified).length

  return (
    <div className="toolbar">
      <span className="toolbar-hint" hidden={reviewing}>{riding ? 'Esc ends the ride' : focused || microscope || !inCell ? 'Drag to orbit · scroll to zoom' : 'Click an organelle to fly in'}</span>
      {inCell && (
        <>
          <button type="button" className={riding ? 'tool-button is-on' : 'tool-button'} title={viewData.ride.description} onClick={() => setRiding(!riding)}>
            {viewData.ride.name}
          </button>
          <button
            type="button"
            className={microscope ? 'tool-button is-on' : 'tool-button'}
            title="See the cell as a fluorescence microscope would, one stain at a time"
            onClick={() => setMicroscope(!microscope)}
          >
            Microscope
          </button>
          <button
            type="button"
            className={reviewing ? 'tool-button is-on' : 'tool-button'}
            title="Check the atlas's data against its sources and mark entries as verified"
            onClick={() => setReviewing(!reviewing)}
          >
            Review{unverified > 0 ? ` (${unverified} to check)` : ''}
          </button>
        </>
      )}
      {lowQuality && (
        <button
          type="button"
          className="text-button"
          title="Shadows and ambient occlusion were switched off to keep the frame rate up. Click to switch them back on."
          onClick={() => setQuality('high')}
        >
          Performance mode
        </button>
      )}
      {/* The cell's metabolic state: click one to apply it, click it again to return to neutral. */}
      {inCell && (
        <div className="segmented" role="group" aria-label="Metabolic state">
          {study.states.map((state) => (
            <button
              key={state.id}
              type="button"
              className={metabolicState === state.id ? 'is-on' : ''}
              aria-pressed={metabolicState === state.id}
              title={`${state.signal}. ${state.description}`}
              onClick={() => setMetabolicState(metabolicState === state.id ? null : state.id)}
            >
              {state.name}
            </button>
          ))}
        </div>
      )}
      <label className="toolbar-toggle">
        <input type="checkbox" checked={motion} onChange={toggleMotion} />
        Motion
      </label>
      {inCell && (
        <label className="toolbar-toggle">
          <input type="checkbox" checked={showLabels} onChange={toggleLabels} />
          Labels
        </label>
      )}
    </div>
  )
}
