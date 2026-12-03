import { useMemo } from 'react'
import { Matrix4, type Vector3 } from 'three'
import { Instances } from './Instances'
import { OrganelleMaterial } from './OrganelleMaterial'

interface InstancedSpheresProps {
  points: Vector3[]
  radius: number
  color: string
  /** How far each sphere drifts about its place; see OrganelleMaterial. */
  drift?: number
  /** Subdivision of the sphere. Use 0 (20 triangles) for particles only a few pixels across. */
  detail?: number
  /** See Instances. */
  hideWhenFaded?: boolean
}

/** Many small identical spheres (ribosomes, granules) in a single draw call. */
export function InstancedSpheres({ points, radius, color, drift, detail = 1, hideWhenFaded }: InstancedSpheresProps) {
  const matrices = useMemo(() => points.map((p) => new Matrix4().makeTranslation(p.x, p.y, p.z)), [points])

  return (
    <Instances matrices={matrices} hideWhenFaded={hideWhenFaded}>
      <icosahedronGeometry args={[radius, detail]} />
      <OrganelleMaterial color={color} drift={drift} />
    </Instances>
  )
}
