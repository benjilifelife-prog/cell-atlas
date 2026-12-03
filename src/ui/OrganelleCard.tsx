import { organelleById } from '../data/organelles'
import { useAtlasStore } from '../state/useAtlasStore'

/** Name and description of the focused organelle, with the way back to the overview. */
export function OrganelleCard() {
  const focusedId = useAtlasStore((state) => state.focus?.organelleId)
  const clearFocus = useAtlasStore((state) => state.clearFocus)
  const organelle = focusedId ? organelleById.get(focusedId) : undefined
  if (!organelle) return null

  return (
    <aside className="organelle-card">
      <h2>{organelle.name}</h2>
      <p>{organelle.description}</p>
      <button type="button" className="button" onClick={clearFocus}>
        ← Back to cell <kbd>Esc</kbd>
      </button>
    </aside>
  )
}
