import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { ER_STACK_SPACING, erStacks, labelAnchors, PERINUCLEAR_ER } from '../cellLayout'
import { buildRoughEr } from '../geometry/roughEr'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { InstancedSpheres } from './InstancedSpheres'
import { OrganelleMaterial } from './OrganelleMaterial'

export function RoughER() {
  const { geometry, ribosomes } = useMemo(() => buildRoughEr(PERINUCLEAR_ER, erStacks, ER_STACK_SPACING), [])
  const { center, radius } = labelAnchors['rough-er'].focus

  return (
    <Selectable id="rough-er" center={center} radius={radius} focusAtHit>
      <mesh geometry={geometry} castShadow receiveShadow>
        <OrganelleMaterial color={palette['rough-er']} side={DoubleSide} />
      </mesh>
      {/* Same colour as the free ribosomes: they are the same particle, bound to the membrane. */}
      <InstancedSpheres points={ribosomes} radius={0.055} color={palette.ribosome} detail={0} hideWhenFaded />
    </Selectable>
  )
}
