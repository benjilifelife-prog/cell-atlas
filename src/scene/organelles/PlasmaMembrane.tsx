import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { labelAnchors } from '../cellLayout'
import { createCellShell } from '../geometry/cellShape'
import { buildMicrovilli } from '../geometry/microvilli'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { Instances } from './Instances'
import { OrganelleMaterial } from './OrganelleMaterial'

export function PlasmaMembrane() {
  const shell = useMemo(() => createCellShell(), [])
  const microvilli = useMemo(() => buildMicrovilli(), [])
  const { center, radius } = labelAnchors['plasma-membrane'].focus

  return (
    <Selectable id="plasma-membrane" center={center} radius={radius} envelope focusAtHit>
      {/* Drawn after everything inside it so the film blends over the contents. */}
      <mesh geometry={shell} renderOrder={10}>
        <OrganelleMaterial color={palette['plasma-membrane']} opacity={0.4} roughness={0.25} side={DoubleSide} film />
      </mesh>
      <Instances matrices={microvilli} hideWhenFaded>
        <capsuleGeometry args={[0.035, 1, 2, 5]} />
        <OrganelleMaterial color={palette['plasma-membrane']} roughness={0.4} drift={0.03} />
      </Instances>
    </Selectable>
  )
}
