import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { glycogenGranules, labelAnchors } from '../cellLayout'
import { createCellShell } from '../geometry/cellShape'
import { detailPalette, palette } from '../palette'
import { Selectable } from '../Selectable'
import { InstancedSpheres } from './InstancedSpheres'
import { OrganelleMaterial } from './OrganelleMaterial'

// Slightly inside the membrane, so a click on empty interior lands on the cytosol.
const CYTOSOL_SCALE = 0.965

export function Cytosol() {
  const geometry = useMemo(() => createCellShell(CYTOSOL_SCALE), [])
  const { center, radius } = labelAnchors.cytosol.focus

  return (
    <Selectable id="cytosol" center={center} radius={radius} envelope>
      <mesh geometry={geometry} renderOrder={9}>
        <OrganelleMaterial color={palette.cytosol} opacity={0.05} side={DoubleSide} />
      </mesh>
      <InstancedSpheres points={glycogenGranules} radius={0.065} color={detailPalette.glycogen} />
    </Selectable>
  )
}
