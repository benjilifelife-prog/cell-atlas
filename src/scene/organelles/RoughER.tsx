import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { labelAnchors, ROUGH_ER } from '../cellLayout'
import { buildRoughEr } from '../geometry/roughEr'
import { detailPalette, palette } from '../palette'
import { Selectable } from '../Selectable'
import { InstancedSpheres } from './InstancedSpheres'
import { OrganelleMaterial } from './OrganelleMaterial'

export function RoughER() {
  const { geometry, ribosomes } = useMemo(() => buildRoughEr(ROUGH_ER), [])
  const { center, radius } = labelAnchors['rough-er'].focus

  return (
    <Selectable id="rough-er" center={center} radius={radius}>
      <mesh geometry={geometry}>
        <OrganelleMaterial color={palette['rough-er']} side={DoubleSide} />
      </mesh>
      <InstancedSpheres points={ribosomes} radius={0.05} color={detailPalette.boundRibosome} />
    </Selectable>
  )
}
