import { useMemo } from 'react'
import { Matrix4, type Vector3 } from 'three'
import { Instances } from './Instances'
import { OrganelleMaterial } from './OrganelleMaterial'

interface InstancedSpheresProps {
  points: Vector3[]
  radius: number
  color: string
}

/** Many small identical spheres (ribosomes, granules) in a single draw call. */
export function InstancedSpheres({ points, radius, color }: InstancedSpheresProps) {
  const matrices = useMemo(() => points.map((p) => new Matrix4().makeTranslation(p.x, p.y, p.z)), [points])

  return (
    <Instances matrices={matrices}>
      <icosahedronGeometry args={[radius, 1]} />
      <OrganelleMaterial color={color} />
    </Instances>
  )
}
