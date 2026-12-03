import { Matrix4, Quaternion, Vector3 } from 'three'
import { CANALICULUS, inCutaway, SINUSOIDAL_MIN_NORMAL_Y, surfaceNormal, surfacePoint } from './cellShape'
import { mulberry32, randomRange, randomUnitVector } from './seededRandom'

const SINUSOIDAL_SAMPLES = 9000
const CANALICULAR_COUNT = 700
const Y_AXIS = new Vector3(0, 1, 0)

/**
 * Placement of microvilli (unit-length, along local y) on the two membrane domains that
 * carry them: the sinusoidal faces and the inside of the bile canaliculus.
 */
export function buildMicrovilli(seed = 53): Matrix4[] {
  const rng = mulberry32(seed)
  const matrices: Matrix4[] = []
  const orientation = new Quaternion()

  const add = (base: Vector3, normal: Vector3, length: number) => {
    // Lean each one a little so they do not look combed.
    const lean = normal.clone().addScaledVector(randomUnitVector(rng), 0.25).normalize()
    orientation.setFromUnitVectors(Y_AXIS, lean)
    const middle = base.clone().addScaledVector(lean, length / 2)
    matrices.push(new Matrix4().compose(middle, orientation, new Vector3(1, length, 1)))
  }

  for (let i = 0; i < SINUSOIDAL_SAMPLES; i++) {
    const direction = randomUnitVector(rng)
    const normal = surfaceNormal(direction)
    if (Math.abs(normal.y) < SINUSOIDAL_MIN_NORMAL_Y || inCutaway(direction)) continue
    add(surfacePoint(direction), normal, randomRange(rng, 0.3, 0.5))
  }

  for (let i = 0; i < CANALICULAR_COUNT; i++) {
    const angle = rng() * Math.PI * 2
    const outward = new Vector3(Math.cos(angle), 0, Math.sin(angle))
    if (inCutaway(outward)) continue
    // Aim slightly above or below the equator to land on the walls of the groove.
    const height = randomRange(rng, -CANALICULUS.halfWidth, CANALICULUS.halfWidth) * 0.8
    const base = surfacePoint(outward.clone().multiplyScalar(8.6).setY(height))
    add(base, surfaceNormal(outward), randomRange(rng, 0.14, 0.24))
  }

  return matrices
}
