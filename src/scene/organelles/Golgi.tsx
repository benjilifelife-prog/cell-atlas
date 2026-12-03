import { useMemo } from 'react'
import { Quaternion, Vector3 } from 'three'
import { GOLGI } from '../cellLayout'
import { buildGolgi } from '../geometry/golgi'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { OrganelleMaterial } from './OrganelleMaterial'

export function Golgi() {
  const geometry = useMemo(() => buildGolgi(), [])
  // The stack is built with its trans face along +y; turn that to point away from the nucleus.
  const orientation = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), GOLGI.normal), [])

  return (
    <Selectable id="golgi" center={GOLGI.center.toArray()} radius={GOLGI.radius + 0.3}>
      <mesh geometry={geometry} position={GOLGI.center} quaternion={orientation}>
        <OrganelleMaterial color={palette.golgi} />
      </mesh>
    </Selectable>
  )
}
