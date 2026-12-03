import { useMemo } from 'react'
import { CENTROSOME, inViewCorridor, labelAnchors, PERINUCLEAR_CLEARANCE } from '../cellLayout'
import { buildActinCortex, buildMicrotubules, microtubulePaths } from '../geometry/cytoskeleton'
import { useCellEffect } from '../../state/useStudyStore'
import { detailPalette, palette } from '../palette'
import { Selectable } from '../Selectable'
import { MicrotubuleTraffic } from './MicrotubuleTraffic'
import { OrganelleMaterial } from './OrganelleMaterial'

export function Cytoskeleton() {
  const paths = useMemo(
    // Keep microtubules out of the line of sight between the home camera and the nucleus.
    () => microtubulePaths(CENTROSOME.center, PERINUCLEAR_CLEARANCE, (p) => inViewCorridor(p)),
    [],
  )
  const microtubules = useMemo(() => buildMicrotubules(paths), [paths])
  const actin = useMemo(() => buildActinCortex(), [])
  const { center, radius } = labelAnchors.cytoskeleton.focus
  // Drugs that stop tubulin polymerising leave the cell without microtubules, or traffic on them.
  const microtubulesLost = useCellEffect('microtubules-lost')

  return (
    <Selectable id="cytoskeleton" center={center} radius={radius}>
      <mesh geometry={microtubules} visible={!microtubulesLost}>
        <OrganelleMaterial color={palette.cytoskeleton} />
      </mesh>
      <mesh geometry={actin}>
        <OrganelleMaterial color={detailPalette.actin} />
      </mesh>
      {!microtubulesLost && <MicrotubuleTraffic paths={paths} />}
    </Selectable>
  )
}
