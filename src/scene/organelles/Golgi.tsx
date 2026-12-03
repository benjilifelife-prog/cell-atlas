import { useMemo } from 'react'
import { Quaternion, Vector3 } from 'three'
import { GOLGI_FOCUS_RADIUS, golgiStacks } from '../cellLayout'
import { buildGolgi } from '../geometry/golgi'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { OrganelleMaterial } from './OrganelleMaterial'

const Y_AXIS = new Vector3(0, 1, 0)

export function Golgi() {
  const geometry = useMemo(() => buildGolgi(), [])
  // The stack is built with its trans face along +y; turn that to each stack's own normal.
  const orientations = useMemo(
    () => golgiStacks.map((stack) => new Quaternion().setFromUnitVectors(Y_AXIS, stack.normal)),
    [],
  )

  return (
    <>
      {golgiStacks.map((stack, i) => (
        <Selectable
          key={i}
          id="golgi"
          instance={i}
          center={stack.center.toArray()}
          radius={GOLGI_FOCUS_RADIUS * stack.scale}
        >
          <mesh geometry={geometry} position={stack.center} quaternion={orientations[i]} scale={stack.scale} castShadow receiveShadow>
            <OrganelleMaterial color={palette.golgi} />
          </mesh>
        </Selectable>
      ))}
    </>
  )
}
