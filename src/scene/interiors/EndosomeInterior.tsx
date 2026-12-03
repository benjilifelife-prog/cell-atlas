import { useMemo } from 'react'
import { CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { mergeParts } from '../geometry/parametric'
import { pointsInBowl, ringPoints } from '../geometry/section'
import { mulberry32 } from '../geometry/seededRandom'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { CutSphere } from './CutSphere'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  lining: '#333b82',
  innerVesicle: '#c4ccff',
  cargo: '#f7cf7e',
  rab: '#ffffff',
}

const rng = mulberry32(85)
// Cargo taken up from outside the cell, such as lipoprotein particles.
const cargo = pointsInBowl(rng, 18, 0.75)
// Vesicles budded inward, carrying receptors marked for destruction.
const innerVesicles = pointsInBowl(rng, 7, 0.6)
// Rab GTPases on the cytosolic face, which give the membrane its identity.
const rabs = ringPoints(1.05, [20, 80, 150, 215, 280, 335], -0.02)

/** Tubule that pinches off to return receptors to the cell surface. */
function recyclingTubule() {
  const path = [new Vector3(-0.85, 0.35, -0.3), new Vector3(-1.25, 0.6, -0.3), new Vector3(-1.6, 0.62, -0.25), new Vector3(-1.9, 0.5, -0.2)]
  const end = path[path.length - 1]
  return mergeParts([
    new TubeGeometry(new CatmullRomCurve3(path), 24, 0.13, 10),
    new SphereGeometry(0.13, 12, 8).translate(end.x, end.y, end.z),
  ])
}

const slots: Slots = {
  membrane: ringPoints(0.965, [40, 300, 160, 230]),
  lumen: [new Vector3(0.3, 0.25, -0.08), new Vector3(-0.2, -0.35, -0.08), new Vector3(0.35, -0.3, -0.08)],
}

/** An endosome cut open: sorted cargo and inward-budded vesicles, with a recycling tubule leaving. */
export function EndosomeInterior({ focus }: { focus: FocusTarget }) {
  const tubule = useMemo(recyclingTubule, [])

  return (
    <InteriorStage focus={focus} slots={slots}>
      <CutSphere membrane={palette.endosome} lining={colors.lining}>
        <mesh geometry={tubule}>
          <OrganelleMaterial color={palette.endosome} />
        </mesh>
        <InstancedSpheres points={cargo} radius={0.07} color={colors.cargo} drift={0.035} />
        <InstancedSpheres points={innerVesicles} radius={0.14} color={colors.innerVesicle} drift={0.02} />
        <InstancedSpheres points={rabs} radius={0.05} color={colors.rab} />
      </CutSphere>
    </InteriorStage>
  )
}
