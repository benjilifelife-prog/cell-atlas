import { useMemo } from 'react'
import { SMOOTH_ER } from '../cellLayout'
import { buildSmoothEr } from '../geometry/smoothEr'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { OrganelleMaterial } from './OrganelleMaterial'

export function SmoothER() {
  const { center, radius } = SMOOTH_ER
  const geometry = useMemo(() => buildSmoothEr(center, radius), [center, radius])

  return (
    <Selectable id="smooth-er" center={center.toArray()} radius={radius + 0.4}>
      <mesh geometry={geometry}>
        <OrganelleMaterial color={palette['smooth-er']} />
      </mesh>
    </Selectable>
  )
}
