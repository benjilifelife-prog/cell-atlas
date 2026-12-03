import { Line } from '@react-three/drei'
import { atlas } from '../../data/loader'
import { useAtlasStore } from '../../state/useAtlasStore'
import type { PlacedReaction } from '../interiors/placeReactions'
import { pathwayColor } from '../palette'
import { ReactionNode } from './ReactionNode'

/** Line through a pathway's markers in step order, closed into a loop for a cyclic pathway. */
function PathwayLink({ pathwayId, placed }: { pathwayId: string; placed: PlacedReaction[] }) {
  const active = useAtlasStore((state) => {
    const selected = state.selectedReactionId && atlas.reactionById.get(state.selectedReactionId)
    return selected ? selected.pathway === pathwayId : false
  })
  const pathway = atlas.pathwayById.get(pathwayId)!
  const steps = pathway.steps
    .map((step) => placed.find(({ reaction }) => reaction.id === step))
    .filter((step) => step !== undefined)
  if (steps.length < 2) return null

  const points = steps.map(({ position }) => position)
  // Only close the loop if the whole cycle happens in this organelle.
  if (pathway.cyclic && steps.length === pathway.steps.length) points.push(points[0])

  return (
    <Line
      points={points}
      color={pathwayColor(pathwayId)}
      lineWidth={active ? 2.5 : 1.2}
      transparent
      opacity={active ? 0.9 : 0.35}
      dashed
      dashSize={0.03}
      gapSize={0.02}
    />
  )
}

/** The markers for every reaction in an organelle's interior, with a link per pathway. */
export function ReactionNodes({ placed }: { placed: PlacedReaction[] }) {
  const pathwayIds = [...new Set(placed.map(({ reaction }) => reaction.pathway))]

  return (
    <>
      {pathwayIds.map((pathwayId) => (
        <PathwayLink key={pathwayId} pathwayId={pathwayId} placed={placed} />
      ))}
      {placed.map(({ reaction, position }) => (
        <ReactionNode key={reaction.id} reaction={reaction} position={position} />
      ))}
    </>
  )
}
