import { study } from '../data/study'
import { useAtlasStore } from '../state/useAtlasStore'
import { useStudyStore } from '../state/useStudyStore'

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

  return (
    <div className="toolbar">
      <span className="toolbar-hint">
        {focused ? 'Drag to orbit · scroll to zoom' : 'Click an organelle to fly in · drag to orbit · scroll to zoom'}
      </span>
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
      <label className="toolbar-toggle">
        <input type="checkbox" checked={motion} onChange={toggleMotion} />
        Motion
      </label>
      <label className="toolbar-toggle">
        <input type="checkbox" checked={showLabels} onChange={toggleLabels} />
        Labels
      </label>
    </div>
  )
}
