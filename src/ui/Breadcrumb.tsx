import { atlas } from '../data/loader'
import { useAtlasStore } from '../state/useAtlasStore'
import { ViewSwitcher } from './views/ViewSwitcher'

/** Title bar showing where the camera is: the whole cell, or one organelle within it. */
export function Breadcrumb() {
  const focusedId = useAtlasStore((state) => state.focus?.organelleId)
  const clearFocus = useAtlasStore((state) => state.clearFocus)
  const focused = focusedId ? atlas.organelleById.get(focusedId) : undefined

  return (
    <nav className="breadcrumb" aria-label="Location">
      <span className="breadcrumb-mark" aria-hidden="true" />
      <span className="breadcrumb-title">Cell Atlas</span>
      {focused ? (
        <>
          <button type="button" className="breadcrumb-link" onClick={clearFocus}>
            Hepatocyte
          </button>
          <span className="breadcrumb-separator">›</span>
          <span className="breadcrumb-current">{focused.name}</span>
        </>
      ) : (
        <ViewSwitcher />
      )}
    </nav>
  )
}
