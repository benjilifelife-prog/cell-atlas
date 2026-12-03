import { NUCLEOLUS } from '../cellLayout'
import { palette } from '../palette'
import { Selectable } from '../Selectable'
import { OrganelleMaterial } from './OrganelleMaterial'

export function Nucleolus() {
  const { center, radius } = NUCLEOLUS

  return (
    <Selectable id="nucleolus" center={center.toArray()} radius={radius * 1.2} visibleWith={['nucleus']}>
      <mesh position={center} castShadow receiveShadow>
        <icosahedronGeometry args={[radius, 4]} />
        <OrganelleMaterial color={palette.nucleolus} roughness={0.9} />
      </mesh>
    </Selectable>
  )
}
