import { useAtlasStore } from '../state/useAtlasStore'

export function Toolbar() {
  const showLabels = useAtlasStore((state) => state.showLabels)
  const toggleLabels = useAtlasStore((state) => state.toggleLabels)
  const focused = useAtlasStore((state) => state.focus !== null)

  return (
    <div className="toolbar">
      <span className="toolbar-hint">
        {focused ? 'Drag to orbit · scroll to zoom' : 'Click an organelle to fly in · drag to orbit · scroll to zoom'}
      </span>
      <label className="toolbar-toggle">
        <input type="checkbox" checked={showLabels} onChange={toggleLabels} />
        Labels
      </label>
    </div>
  )
}
