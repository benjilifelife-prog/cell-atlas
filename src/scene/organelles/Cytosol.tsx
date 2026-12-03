import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { labelAnchors } from '../cellLayout'
import { createCellShell } from '../geometry/cellShape'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { OrganelleMaterial } from './OrganelleMaterial'

// Slightly inside the membrane, so a click on empty interior lands on the cytosol.
const CYTOSOL_SCALE = 0.965

export function Cytosol() {
  const shell = useMemo(() => createCellShell(CYTOSOL_SCALE), [])
  const { center, radius } = labelAnchors.cytosol.focus

  return (
    <Selectable id="cytosol" center={center} radius={radius} envelope>
      <mesh geometry={shell} renderOrder={9}>
        <OrganelleMaterial color={palette.cytosol} opacity={0.04} side={DoubleSide} />
      </mesh>
    </Selectable>
  )
}
