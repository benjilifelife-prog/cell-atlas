import { useMemo } from 'react'
import { labelAnchors } from '../cellLayout'
import { buildActinCortex, buildMicrotubules } from '../geometry/cytoskeleton'
import { microtubuleRoutes } from '../microtubuleRoutes'
import { useCellEffect } from '../../state/useStudyStore'
import { detailPalette, palette } from '../palette'
import { Selectable } from '../Selectable'
import { MicrotubuleTraffic } from './MicrotubuleTraffic'
import { OrganelleMaterial } from './OrganelleMaterial'

export function Cytoskeleton() {
  const microtubules = useMemo(() => buildMicrotubules(microtubuleRoutes), [])
  const actin = useMemo(() => buildActinCortex(), [])
  const { center, radius } = labelAnchors.cytoskeleton.focus
  // Drugs that stop tubulin polymerising leave the cell without microtubules, or traffic on them.
  const microtubulesLost = useCellEffect('microtubules-lost')

  return (
    <Selectable id="cytoskeleton" center={center} radius={radius}>
      {/* The parts are named so that a stain can light up one and not the other. */}
      <mesh geometry={microtubules} visible={!microtubulesLost} userData={{ part: 'microtubules' }}>
        <OrganelleMaterial color={palette.cytoskeleton} />
      </mesh>
      <mesh geometry={actin} userData={{ part: 'actin' }}>
        <OrganelleMaterial color={detailPalette.actin} />
      </mesh>
      {!microtubulesLost && <MicrotubuleTraffic paths={microtubuleRoutes} />}
    </Selectable>
  )
}
