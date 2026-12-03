import { useMemo } from 'react'
import { DoubleSide } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { halfSphere, ringPoints } from '../geometry/section'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  monolayer: '#c9a93a',
  core: '#e6cd62',
  coreCentre: '#d4b23c',
  coatProtein: '#f3e6b0',
}

const MONOLAYER = 0.045
// Perilipins and lipases sit on the surface, where the droplet meets the cytosol.
const coatProteins = ringPoints(1.05, [10, 50, 95, 140, 185, 230, 275, 320], -0.02)

const slots: Slots = {
  surface: ringPoints(0.98, [50, 230, 320, 140]),
  core: ringPoints(0.45, [90, 210, 330]),
}

/**
 * A lipid droplet cut open. Unlike other organelles it has no lumen: a core of neutral
 * fat fills it, wrapped in a single layer of phospholipid.
 */
export function LipidDropletInterior({ focus }: { focus: FocusTarget }) {
  const shell = useMemo(() => halfSphere(1), [])

  return (
    <InteriorStage focus={focus} slots={slots}>
      <mesh geometry={shell} receiveShadow>
        <OrganelleMaterial color={palette['lipid-droplet']} roughness={0.25} side={DoubleSide} />
      </mesh>
      <mesh>
        <ringGeometry args={[1 - MONOLAYER, 1, 72]} />
        <OrganelleMaterial color={colors.monolayer} side={DoubleSide} />
      </mesh>
      <mesh>
        <circleGeometry args={[1 - MONOLAYER, 72]} />
        <OrganelleMaterial color={colors.core} roughness={0.6} side={DoubleSide} />
      </mesh>
      {/* A slightly darker centre gives the flat cut face some depth. */}
      <mesh position-z={0.004}>
        <circleGeometry args={[0.55, 64]} />
        <OrganelleMaterial color={colors.coreCentre} roughness={0.6} side={DoubleSide} />
      </mesh>
      <InstancedSpheres points={coatProteins} radius={0.06} color={colors.coatProtein} />
    </InteriorStage>
  )
}
