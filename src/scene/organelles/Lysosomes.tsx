import { useMemo } from 'react'
import { IcosahedronGeometry } from 'three'
import { lysosomes } from '../cellLayout'
import { palette } from '../palette'
import { OrganelleBodies } from './OrganelleBodies'

export function Lysosomes() {
  // Unit sphere; each body's scale sets its size.
  const geometry = useMemo(() => new IcosahedronGeometry(1, 3), [])
  return <OrganelleBodies id="lysosome" bodies={lysosomes} geometry={geometry} color={palette.lysosome} />
}
