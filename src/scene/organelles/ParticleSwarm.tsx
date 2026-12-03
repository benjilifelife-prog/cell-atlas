import type { Vector3 } from 'three'
import { useViewStore } from '../../state/useViewStore'
import { labelAnchors } from '../cellLayout'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { InstancedSpheres } from './InstancedSpheres'

interface ParticleSwarmProps {
  id: string
  points: Vector3[]
  radius: number
  /** How far each particle drifts about its place. */
  drift?: number
}

/**
 * A structure made of many small particles (ribosomes, vesicles, glycogen granules).
 * The whole swarm is one organelle; clicking flies to the particles under the pointer.
 */
export function ParticleSwarm({ id, points, radius, drift }: ParticleSwarmProps) {
  const focus = labelAnchors[id].focus
  // From the home view the smallest particles are a few pixels across and need few triangles.
  // On the kinesin ride they pass close to the eye and are drawn rounder.
  const riding = useViewStore((state) => state.riding)
  const detail = riding ? 1 : radius < 0.1 ? 0 : 1

  return (
    <Selectable id={id} center={focus.center} radius={focus.radius} focusAtHit>
      <InstancedSpheres points={points} radius={radius} color={palette[id]} drift={drift} detail={detail} hideWhenFaded />
    </Selectable>
  )
}
