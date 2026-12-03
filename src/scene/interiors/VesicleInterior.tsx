import { useMemo } from 'react'
import { EdgesGeometry, IcosahedronGeometry, Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { pointsInBowl, ringPoints, rods } from '../geometry/section'
import { mulberry32 } from '../geometry/seededRandom'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { CutSphere } from './CutSphere'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  lining: '#7d5f24',
  coat: '#fff3d6',
  cargo: '#ffe3a3',
  gtpase: '#ffffff',
}

const COAT_RADIUS = 1.13

const cargo = pointsInBowl(mulberry32(87), 14, 0.72)
// The small GTPase that starts coat assembly, anchored in the membrane.
const gtpases = ringPoints(1.04, [70, 190, 310], -0.02)

/** The coat: a cage of protein struts around the vesicle. Only the back half remains after the cut. */
function coatCage() {
  const edges = new EdgesGeometry(new IcosahedronGeometry(COAT_RADIUS, 1)).attributes.position
  const struts: [Vector3, Vector3][] = []
  for (let i = 0; i < edges.count; i += 2) {
    const a = new Vector3().fromBufferAttribute(edges, i)
    const b = new Vector3().fromBufferAttribute(edges, i + 1)
    if (a.z <= 0.05 && b.z <= 0.05) struts.push([a, b])
  }
  return rods(struts, 0.028)
}

const slots: Slots = {
  coat: ringPoints(COAT_RADIUS, [45, 225, 135, 315]),
  membrane: ringPoints(0.965, [0, 180, 90]),
  lumen: [new Vector3(0.3, 0.25, -0.08), new Vector3(-0.3, -0.25, -0.08), new Vector3(0, 0, -0.08)],
}

/** A coated transport vesicle cut open: protein cargo inside, a cage of coat proteins outside. */
export function VesicleInterior({ focus }: { focus: FocusTarget }) {
  const cage = useMemo(coatCage, [])

  return (
    <InteriorStage focus={focus} slots={slots}>
      <CutSphere membrane={palette.vesicle} lining={colors.lining}>
        <mesh geometry={cage}>
          <OrganelleMaterial color={colors.coat} />
        </mesh>
        <InstancedSpheres points={cargo} radius={0.1} color={colors.cargo} drift={0.03} />
        <InstancedSpheres points={gtpases} radius={0.06} color={colors.gtpase} />
      </CutSphere>
    </InteriorStage>
  )
}
