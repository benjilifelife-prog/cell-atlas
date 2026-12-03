import type { BufferGeometry } from 'three'
import type { Body } from '../cellLayout'
import { Selectable } from '../Selectable'
import { OrganelleMaterial } from './OrganelleMaterial'

interface OrganelleBodiesProps {
  id: string
  bodies: Body[]
  geometry: BufferGeometry
  color: string
}

/** An organelle that occurs many times in the cell; each copy is selectable on its own. */
export function OrganelleBodies({ id, bodies, geometry, color }: OrganelleBodiesProps) {
  return (
    <>
      {bodies.map((body, i) => (
        <Selectable key={i} id={id} instance={i} center={body.position.toArray()} radius={body.radius}>
          <mesh geometry={geometry} position={body.position} quaternion={body.quaternion} scale={body.scale}>
            <OrganelleMaterial color={color} />
          </mesh>
        </Selectable>
      ))}
    </>
  )
}
