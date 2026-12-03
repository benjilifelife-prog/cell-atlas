import { Matrix4, Quaternion, Vector3 } from 'three'
import { NUCLEUS } from '../cellLayout'
import { inCutaway } from '../geometry/cellShape'
import { detailPalette } from '../palette'
import { Instances } from './Instances'
import { OrganelleMaterial } from './OrganelleMaterial'

const PORE_SITES = 180
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const TORUS_AXIS = new Vector3(0, 0, 1)
const UNIT_SCALE = new Vector3(1, 1, 1)

// Evenly spread over the envelope (Fibonacci sphere), minus the part the cutaway removes.
// Each ring is turned to lie flat in the envelope.
const poreMatrices = Array.from({ length: PORE_SITES }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / PORE_SITES
  const r = Math.sqrt(1 - y * y)
  return new Vector3(r * Math.cos(i * GOLDEN_ANGLE), y, r * Math.sin(i * GOLDEN_ANGLE))
})
  .filter((direction) => !inCutaway(direction))
  .map((direction) =>
    new Matrix4().compose(
      direction.clone().multiplyScalar(NUCLEUS.radius),
      new Quaternion().setFromUnitVectors(TORUS_AXIS, direction),
      UNIT_SCALE,
    ),
  )

/** Nuclear pore complexes, drawn as small rings set into the envelope. */
export function NuclearPores() {
  return (
    <Instances matrices={poreMatrices}>
      <torusGeometry args={[0.1, 0.035, 6, 12]} />
      <OrganelleMaterial color={detailPalette.nuclearPore} />
    </Instances>
  )
}
