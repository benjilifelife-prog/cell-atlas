import type { CSSProperties } from 'react'
import { type CompartmentLink, compartmentLinks } from '../data/links'
import { atlas } from '../data/loader'
import { goToOrganelle, goToReaction } from '../scene/navigation'
import { pathwayColor } from '../scene/palette'
import { organelleAnchorKey, pinTo } from '../scene/screenAnchors'
import { useActivePathwayId } from '../state/useActivePathway'
import { useAtlasStore } from '../state/useAtlasStore'

/** One way the active pathway leaves or enters the focused organelle. */
function LinkButton({ link, outgoing }: { link: CompartmentLink; outgoing: boolean }) {
  const far = outgoing ? link.to : link.from
  const organelle = atlas.organelleById.get(far.organelleId)!
  const reaction = far.reactionId ? atlas.reactionById.get(far.reactionId) : undefined

  return (
    <button
      type="button"
      className="link-label"
      onClick={() => (reaction ? goToReaction(reaction.id) : goToOrganelle(organelle.id))}
    >
      <span className="link-label-direction">{outgoing ? 'Continues in' : 'Arrives from'}</span>
      <strong>
        {outgoing ? '→' : '←'} {organelle.name}
      </strong>
      {reaction && <span>{reaction.name}</span>}
    </button>
  )
}

/**
 * While an organelle is focused, marks where the active pathway goes next: a clickable
 * label at each other organelle it connects to, held at the edge of the view when that
 * organelle is off screen. The arcs themselves are drawn in the scene.
 */
export function LinkLabels() {
  const pathwayId = useActivePathwayId()
  const focusedId = useAtlasStore((state) => state.focus?.organelleId)
  if (!pathwayId || !focusedId) return null

  // Links with exactly one end here, grouped by the organelle at the other end.
  const crossings = compartmentLinks(atlas, pathwayId)
    .map((link) => ({ link, outgoing: link.from.organelleId === focusedId }))
    .filter(({ link, outgoing }) => outgoing !== (link.to.organelleId === focusedId))
  const byOrganelle = Map.groupBy(crossings, ({ link, outgoing }) => (outgoing ? link.to : link.from).organelleId)

  return (
    <div className="label-layer" style={{ '--pathway': pathwayColor(pathwayId) } as CSSProperties}>
      {[...byOrganelle].map(([organelleId, links]) => (
        <div key={organelleId} className="screen-anchor" data-pin="edge" ref={pinTo(organelleAnchorKey(organelleId))}>
          <div className="link-labels">
            {links.map(({ link, outgoing }, i) => (
              <LinkButton key={i} link={link} outgoing={outgoing} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
