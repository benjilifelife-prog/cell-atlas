import type { CSSProperties } from 'react'
import { atlas } from '../data/loader'
import type { Organelle } from '../data/schema'
import { isFiltering, searchReactions } from '../lib/search'
import { type LabelAnchor, labelAnchors } from '../scene/cellLayout'
import { pickOrganelle } from '../scene/navigation'
import { palette } from '../scene/palette'
import { organelleAnchorKey, pinTo } from '../scene/screenAnchors'
import { useAtlasStore } from '../state/useAtlasStore'
import { affectedOrganelles, useActivePerturbation } from '../state/useStudyStore'

interface OrganelleLabelProps {
  organelle: Organelle
  anchor: LabelAnchor
  /** Set back because the current search or filter has no reactions here. */
  dimmed: boolean
  /** Caught up in the applied toxin or disease. */
  affected: boolean
}

function OrganelleLabel({ organelle, anchor, dimmed, affected }: OrganelleLabelProps) {
  const { organelleId, instance } = anchor.focus
  const highlighted = useAtlasStore(
    (state) => state.hovered?.organelleId === organelleId && state.hovered.instance === instance,
  )
  const setHovered = useAtlasStore((state) => state.setHovered)
  const state = `${highlighted ? 'is-highlighted' : dimmed ? 'is-dimmed' : ''} ${affected ? 'is-affected' : ''}`

  return (
    <div
      className="screen-anchor has-dot"
      data-pin="stem"
      style={{ '--organelle': palette[organelle.id] } as CSSProperties}
      ref={pinTo(organelleAnchorKey(organelle.id))}
    >
      <button
        type="button"
        className={`organelle-label ${state}`}
        onClick={() => pickOrganelle(anchor.focus)}
        onPointerEnter={() => setHovered({ organelleId, instance })}
        onPointerLeave={() => setHovered(null)}
      >
        <span className="organelle-label-swatch" />
        {organelle.name}
      </button>
    </div>
  )
}

/**
 * One clickable label per organelle in the overview; hidden while an organelle is focused.
 * While a search or filter is set, the organelles holding its matches stand out.
 */
export function OrganelleLabels() {
  const visible = useAtlasStore((state) => state.showLabels && state.focus === null)
  const filter = useAtlasStore((state) => state.filter)
  const perturbation = useActivePerturbation()
  if (!visible) return null
  const affected = perturbation ? affectedOrganelles(perturbation) : undefined

  const matched = isFiltering(filter)
    ? new Set(searchReactions(atlas, filter).map((reaction) => reaction.organelle))
    : undefined

  return (
    <div className="label-layer">
      {atlas.organelles.map((organelle) => {
        const anchor = labelAnchors[organelle.id]
        if (!anchor) return null
        const dimmed = matched !== undefined && !matched.has(organelle.id)
        return (
          <OrganelleLabel key={organelle.id} organelle={organelle} anchor={anchor} dimmed={dimmed} affected={affected?.has(organelle.id) ?? false} />
        )
      })}
    </div>
  )
}
