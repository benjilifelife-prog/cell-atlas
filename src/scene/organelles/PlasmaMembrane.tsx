import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { labelAnchors } from '../cellLayout'
import { createCellShell } from '../geometry/cellShape'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { OrganelleMaterial } from './OrganelleMaterial'

export function PlasmaMembrane() {
  const geometry = useMemo(() => createCellShell(), [])
  const { center, radius } = labelAnchors['plasma-membrane'].focus

  return (
    <Selectable id="plasma-membrane" center={center} radius={radius} envelope focusAtHit>
      {/* Drawn after everything inside it so the tint blends over the contents. */}
      <mesh geometry={geometry} renderOrder={10}>
        <OrganelleMaterial color={palette['plasma-membrane']} opacity={0.2} roughness={0.3} side={DoubleSide} />
      </mesh>
    </Selectable>
  )
}
