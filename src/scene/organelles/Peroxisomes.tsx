import { useMemo } from 'react'
import { IcosahedronGeometry } from 'three'
import { peroxisomes } from '../cellLayout'
import { palette } from '../palette'
import { OrganelleBodies } from './OrganelleBodies'

export function Peroxisomes() {
  // Unit sphere; each body's scale sets its size.
  const geometry = useMemo(() => new IcosahedronGeometry(1, 3), [])
  return <OrganelleBodies id="peroxisome" bodies={peroxisomes} geometry={geometry} color={palette.peroxisome} />
}
