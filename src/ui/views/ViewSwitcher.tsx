import { type ViewId, viewData } from '../../data/views'
import { useViewStore } from '../../state/useViewStore'

/** Chooses the scene: the cell itself, or one of the views that step away from it. */
export function ViewSwitcher() {
  const view = useViewStore((state) => state.view)
  const setView = useViewStore((state) => state.setView)
  const current = viewData.views.find((entry) => entry.id === view)!

  return (
    <label className="view-switcher" title={current.description}>
      <span className="visually-hidden">View</span>
      <select value={view} onChange={(event) => setView(event.target.value as ViewId)}>
        {viewData.views.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}
