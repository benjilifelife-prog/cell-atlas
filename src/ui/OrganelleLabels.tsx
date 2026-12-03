import { type Organelle, organelles } from '../data/organelles'
import { type LabelAnchor, labelAnchors } from '../scene/cellLayout'
import { labelElements } from '../scene/LabelProjector'
import { useAtlasStore } from '../state/useAtlasStore'

function OrganelleLabel({ organelle, anchor }: { organelle: Organelle; anchor: LabelAnchor }) {
  const { organelleId, instance } = anchor.focus
  const highlighted = useAtlasStore(
    (state) => state.hovered?.organelleId === organelleId && state.hovered.instance === instance,
  )
  const focusOn = useAtlasStore((state) => state.focusOn)
  const setHovered = useAtlasStore((state) => state.setHovered)

  return (
    <div
      className="organelle-label-anchor"
      ref={(element) => {
        if (!element) return
        labelElements.set(organelle.id, element)
        return () => void labelElements.delete(organelle.id)
      }}
    >
      <button
        type="button"
        className={highlighted ? 'organelle-label is-highlighted' : 'organelle-label'}
        onClick={() => focusOn(anchor.focus)}
        onPointerEnter={() => setHovered({ organelleId, instance })}
        onPointerLeave={() => setHovered(null)}
      >
        {organelle.name}
      </button>
    </div>
  )
}

/** One clickable label per organelle in the overview; hidden while an organelle is focused. */
export function OrganelleLabels() {
  const visible = useAtlasStore((state) => state.showLabels && state.focus === null)
  if (!visible) return null

  return (
    <div className="label-layer">
      {organelles.map((organelle) => {
        const anchor = labelAnchors[organelle.id]
        return anchor ? <OrganelleLabel key={organelle.id} organelle={organelle} anchor={anchor} /> : null
      })}
    </div>
  )
}
