import { useMemo } from 'react'
import { CapsuleGeometry } from 'three'
import { mitochondria } from '../cellLayout'
import { palette } from '../palette'
import { OrganelleBodies } from './OrganelleBodies'

const BEND = 0.14

/** Capsule along y, bowed slightly into the familiar bean shape. */
function createMitochondrionGeometry() {
  const geometry = new CapsuleGeometry(0.36, 1, 8, 20, 8)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    position.setX(i, position.getX(i) + BEND * y * y)
  }
  return geometry
}

export function Mitochondria() {
  const geometry = useMemo(createMitochondrionGeometry, [])
  return <OrganelleBodies id="mitochondrion" bodies={mitochondria} geometry={geometry} color={palette.mitochondrion} />
}
