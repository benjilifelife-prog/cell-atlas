import { useMemo } from 'react'
import { labelAnchors, smoothErZones } from '../cellLayout'
import { insideCell } from '../geometry/cellShape'
import { buildSmoothEr } from '../geometry/smoothEr'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { OrganelleMaterial } from './OrganelleMaterial'

export function SmoothER() {
  const geometry = useMemo(() => buildSmoothEr(smoothErZones, (p) => insideCell(p, 0.6)), [])
  const { center, radius } = labelAnchors['smooth-er'].focus

  return (
    <Selectable id="smooth-er" center={center} radius={radius} focusAtHit>
      <mesh geometry={geometry} castShadow receiveShadow>
        <OrganelleMaterial color={palette['smooth-er']} />
      </mesh>
    </Selectable>
  )
}
