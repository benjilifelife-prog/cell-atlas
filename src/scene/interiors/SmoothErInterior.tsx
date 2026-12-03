import { useMemo } from 'react'
import { DoubleSide, LineCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { mergeParts } from '../geometry/parametric'
import { halfTorus, ringPoints } from '../geometry/section'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  lumen: '#0d4f45',
  enzyme: '#c8fff3',
  glycogen: '#d9c9a3',
}

// One polygon of the tubular network: a ring of tubule opened along its length.
const RING = 0.78
const TUBE = 0.25
const WALL = 0.04
const OUTER_WALL = RING + TUBE - WALL / 2
const INNER_WALL = RING - TUBE + WALL / 2

/** Closed tubules running on to the rest of the network, attached behind the cut face. */
function connectingTubules() {
  const z = -0.19
  return mergeParts(
    [30, 150, 270].flatMap((degrees) => {
      const angle = (degrees * Math.PI) / 180
      const direction = new Vector3(Math.cos(angle), Math.sin(angle), 0)
      const start = direction.clone().multiplyScalar(RING + TUBE - 0.04).setZ(z)
      const end = direction.clone().multiplyScalar(1.65).setZ(z)
      return [
        new TubeGeometry(new LineCurve3(start, end), 1, 0.17, 12),
        new SphereGeometry(0.17, 12, 8).translate(end.x, end.y, end.z),
      ]
    }),
  )
}

// Enzymes embedded in the membrane, seen where the cut crosses them.
const enzymes = [...ringPoints(OUTER_WALL, [0, 60, 105, 170, 215, 255, 305, 340], 0), ...ringPoints(INNER_WALL, [40, 130, 230, 320], 0)]
// Glycogen rosettes cluster around smooth ER tubules.
const glycogen = ringPoints(0.22, [0, 60, 120, 180, 240, 300], -0.1)

const slots: Slots = {
  membrane: ringPoints(OUTER_WALL, [80, 195, 320, 140, 260, 20]),
  lumen: ringPoints(RING, [90, 210, 330, 150, 270, 30], -0.06),
}

/**
 * One loop of smooth ER tubule cut open along its length, showing the lumen and the
 * enzymes carried in its membrane. Stubs lead on to the rest of the network.
 */
export function SmoothErInterior({ focus }: { focus: FocusTarget }) {
  const membrane = useMemo(() => halfTorus(RING, TUBE), [])
  const lining = useMemo(() => halfTorus(RING, TUBE - WALL), [])
  const tubules = useMemo(connectingTubules, [])

  return (
    <InteriorStage focus={focus} slots={slots}>
      <mesh geometry={membrane} receiveShadow>
        <OrganelleMaterial color={palette['smooth-er']} side={DoubleSide} />
      </mesh>
      <mesh geometry={lining} receiveShadow>
        <OrganelleMaterial color={colors.lumen} roughness={0.85} side={DoubleSide} />
      </mesh>
      {/* The two cut edges of the membrane. */}
      <mesh>
        <ringGeometry args={[RING + TUBE - WALL, RING + TUBE, 96]} />
        <OrganelleMaterial color={palette['smooth-er']} side={DoubleSide} />
      </mesh>
      <mesh>
        <ringGeometry args={[RING - TUBE, RING - TUBE + WALL, 96]} />
        <OrganelleMaterial color={palette['smooth-er']} side={DoubleSide} />
      </mesh>
      <mesh geometry={tubules} castShadow>
        <OrganelleMaterial color={palette['smooth-er']} />
      </mesh>
      <InstancedSpheres points={enzymes} radius={0.05} color={colors.enzyme} />
      <InstancedSpheres points={glycogen} radius={0.07} color={colors.glycogen} />
    </InteriorStage>
  )
}
