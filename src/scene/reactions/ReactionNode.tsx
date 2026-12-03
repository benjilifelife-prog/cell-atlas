import { type ThreeEvent, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Mesh, Vector3 } from 'three'
import type { Reaction } from '../../data/schema'
import { useAtlasStore } from '../../state/useAtlasStore'
import { pathwayColor } from '../palette'
import { anchorPosition, reactionAnchorKey } from '../screenAnchors'

interface ReactionNodeProps {
  reaction: Reaction
  position: Vector3
  radius: number
}

/** Glowing marker for one reaction, placed where the reaction happens. Click to open its panel. */
export function ReactionNode({ reaction, position, radius }: ReactionNodeProps) {
  const mesh = useRef<Mesh>(null)
  const selected = useAtlasStore((state) => state.selectedReactionId === reaction.id)
  const hovered = useAtlasStore((state) => state.hoveredReactionId === reaction.id)
  const color = pathwayColor(reaction.pathway)

  useFrame(({ clock }) => {
    if (!mesh.current) return
    // Publish where the marker is on screen so its badge can follow it.
    mesh.current.getWorldPosition(anchorPosition(reactionAnchorKey(reaction.id)))
    const pulse = selected ? 1.5 + 0.25 * Math.sin(clock.elapsedTime * 5) : hovered ? 1.4 : 1
    mesh.current.scale.setScalar(pulse)
  })

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    useAtlasStore.getState().selectReaction(reaction.id)
  }
  const hover = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    useAtlasStore.getState().setHoveredReaction(reaction.id)
  }
  const unhover = () => {
    const { hoveredReactionId, setHoveredReaction } = useAtlasStore.getState()
    if (hoveredReactionId === reaction.id) setHoveredReaction(null)
  }

  return (
    <mesh ref={mesh} position={position} onClick={select} onPointerOver={hover} onPointerOut={unhover}>
      <sphereGeometry args={[radius, 20, 14]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected || hovered ? 2.2 : 1.1} />
    </mesh>
  )
}
