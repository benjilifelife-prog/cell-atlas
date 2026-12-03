import { useMemo } from 'react'
import { CENTROSOME, labelAnchors } from '../cellLayout'
import { buildCentrioles } from '../geometry/cytoskeleton'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { OrganelleMaterial } from './OrganelleMaterial'

export function Centrosome() {
  const centrioles = useMemo(() => buildCentrioles(), [])
  const { center, radius } = labelAnchors.centrosome.focus

  return (
    <Selectable id="centrosome" center={center} radius={radius}>
      <group position={CENTROSOME.center}>
        <mesh geometry={centrioles} castShadow receiveShadow>
          <OrganelleMaterial color={palette.centrosome} />
        </mesh>
        {/* Pericentriolar material: the haze of protein the microtubules grow from. */}
        <mesh>
          <icosahedronGeometry args={[0.55, 3]} />
          <OrganelleMaterial color={palette.centrosome} opacity={0.18} />
        </mesh>
      </group>
    </Selectable>
  )
}
