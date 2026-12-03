import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BackSide, BufferAttribute, BufferGeometry, Color, type Points, SphereGeometry, Vector3 } from 'three'
import { mulberry32, randomRange, randomUnitVector } from './geometry/seededRandom'
import { BACKDROP } from './palette'

const RADIUS = 140
const MOTE_COUNT = 320
const MOTE_COLORS = ['#5ee7ff', '#a78bfa', '#ff7ad9', '#ffffff']

/** Sphere around the whole scene, shaded from blue overhead to plum underfoot. */
function createSky(): BufferGeometry {
  const geometry = new SphereGeometry(RADIUS, 32, 24)
  const position = geometry.attributes.position
  const colors = new Float32Array(position.count * 3)
  const [top, middle, bottom] = [BACKDROP.top, BACKDROP.middle, BACKDROP.bottom].map((hex) => new Color(hex))
  const color = new Color()
  for (let i = 0; i < position.count; i++) {
    const height = position.getY(i) / RADIUS
    color.copy(middle).lerp(height > 0 ? top : bottom, Math.abs(height) ** 1.4)
    color.toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  return geometry
}

/** Points of light scattered well outside the cell, so they never get between it and the camera up close. */
function createMotes(): BufferGeometry {
  const rng = mulberry32(101)
  const positions = new Float32Array(MOTE_COUNT * 3)
  const colors = new Float32Array(MOTE_COUNT * 3)
  const point = new Vector3()
  const color = new Color()
  for (let i = 0; i < MOTE_COUNT; i++) {
    point.copy(randomUnitVector(rng)).multiplyScalar(randomRange(rng, 20, 90)).toArray(positions, i * 3)
    color.set(MOTE_COLORS[Math.floor(rng() * MOTE_COLORS.length)]).toArray(colors, i * 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  return geometry
}

/** The setting the cell floats in: a graded sky and a slow drift of distant motes. */
export function Backdrop() {
  const sky = useMemo(createSky, [])
  const motes = useMemo(createMotes, [])
  const drift = useRef<Points>(null)

  useFrame((_, delta) => {
    if (drift.current) drift.current.rotation.y += delta * 0.01
  })

  return (
    <>
      <mesh geometry={sky}>
        <meshBasicMaterial vertexColors side={BackSide} fog={false} depthWrite={false} />
      </mesh>
      <points ref={drift} geometry={motes}>
        <pointsMaterial vertexColors size={2.2} sizeAttenuation={false} transparent opacity={0.7} fog={false} depthWrite={false} />
      </points>
    </>
  )
}
