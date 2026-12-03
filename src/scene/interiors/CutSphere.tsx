import { type ReactNode, useMemo } from 'react'
import { DoubleSide } from 'three'
import { halfSphere } from '../geometry/section'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'

interface CutSphereProps {
  /** Colour of the membrane, outside and on the cut rim. */
  membrane: string
  /** Colour of the wall of the lumen, seen through the opening. */
  lining: string
  /** Thickness of the membrane as a fraction of the radius. */
  wall?: number
  children?: ReactNode
}

/** A round, membrane-bound organelle of unit radius cut open toward the viewer. */
export function CutSphere({ membrane, lining, wall = 0.07, children }: CutSphereProps) {
  const outer = useMemo(() => halfSphere(1), [])
  const inner = useMemo(() => halfSphere(1 - wall), [wall])

  return (
    <>
      <mesh geometry={outer} receiveShadow>
        <OrganelleMaterial color={membrane} side={DoubleSide} />
      </mesh>
      <mesh geometry={inner} receiveShadow>
        <OrganelleMaterial color={lining} roughness={0.8} side={DoubleSide} />
      </mesh>
      <mesh>
        <ringGeometry args={[1 - wall, 1, 72]} />
        <OrganelleMaterial color={membrane} side={DoubleSide} />
      </mesh>
      {children}
    </>
  )
}
