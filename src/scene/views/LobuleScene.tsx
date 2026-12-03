import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, type InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { create } from 'zustand'
import { lobule, zonation } from '../../data/lobule'
import { mulberry32 } from '../geometry/seededRandom'
import { motionTime } from '../motion'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { anchorPosition } from '../screenAnchors'
import { CELL_PITCH, CORNER_RADIUS, corners, edgeAt, featured, hepatocytes, LAYERS, plates, sinusoidAngles, VEIN_RADIUS } from './lobuleLayout'

const HEIGHT = LAYERS * CELL_PITCH + 0.5
const BLOOD_CELLS = 420
const BILE_DROPS = 160
// A hepatocyte doing none of the chosen function, and the vessels.
const RESTING = new Color('#5b4a63')
const VEIN = '#4a63ff'
const ARTERY = '#ff4d5e'
const BILE = '#7dff8a'
const Y_AXIS = new Vector3(0, 1, 0)

/** Which zoned function the hepatocytes are coloured by. */
export const useLobuleStore = create<{ functionId: string; setFunction: (id: string) => void }>((set) => ({
  functionId: lobule.functions[0].id,
  setFunction: (functionId) => set({ functionId }),
}))

// Fixed points for the labels drawn over the scene.
anchorPosition('lobule:central-vein').set(0, HEIGHT / 2, 0)
anchorPosition('lobule:portal-triad').copy(corners[1]).setY(HEIGHT / 2)
anchorPosition('lobule:periportal').set(Math.cos(2.2) * 10.5, HEIGHT / 2, Math.sin(2.2) * 10.5)
anchorPosition('lobule:pericentral').set(Math.cos(2.2) * 3, HEIGHT / 2, Math.sin(2.2) * 3)
anchorPosition('lobule:you').copy(featured.position).setY(HEIGHT / 2)

/** The plates of hepatocytes, each cell tinted by how much of the chosen function it carries out. */
function Hepatocytes() {
  const mesh = useRef<InstancedMesh>(null)
  const functionId = useLobuleStore((state) => state.functionId)
  const box = useMemo(() => new RoundedBoxGeometry(CELL_PITCH * 0.94, CELL_PITCH * 0.94, CELL_PITCH * 0.8, 2, 0.1), [])

  useLayoutEffect(() => {
    if (!mesh.current) return
    const matrix = new Matrix4()
    const turn = new Quaternion()
    const scale = new Vector3(1, 1, 1)
    hepatocytes.forEach((cell, i) => {
      // Each cell faces along its plate, toward the central vein.
      turn.setFromAxisAngle(Y_AXIS, -cell.angle)
      mesh.current!.setMatrixAt(i, matrix.compose(cell.position, turn, scale))
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [])

  useLayoutEffect(() => {
    if (!mesh.current) return
    const chosen = lobule.functions.find((entry) => entry.id === functionId) ?? lobule.functions[0]
    const active = new Color(chosen.color)
    const color = new Color()
    hepatocytes.forEach((cell, i) => {
      color.copy(RESTING).lerp(active, zonation(chosen.profile, cell.place))
      mesh.current!.setColorAt(i, cell === featured ? color.set('#ffffff') : color)
    })
    mesh.current.instanceColor!.needsUpdate = true
  }, [functionId])

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, hepatocytes.length]} geometry={box} castShadow receiveShadow>
      {/* White, so that each cell's own colour shows unchanged. */}
      <OrganelleMaterial color="#ffffff" roughness={0.6} />
    </instancedMesh>
  )
}

/** Blood cells streaming inward along the sinusoids, and bile seeping outward along the plates. */
function Flows() {
  const blood = useRef<InstancedMesh>(null)
  const bile = useRef<InstancedMesh>(null)
  const routes = useMemo(() => {
    const rng = mulberry32(307)
    const along = (angles: number[], count: number, speed: number) =>
      Array.from({ length: count }, () => {
        const angle = angles[Math.floor(rng() * angles.length)]
        return { angle, start: rng(), speed: speed * (0.7 + rng() * 0.6), height: (rng() - 0.5) * (HEIGHT - 0.9), side: (rng() - 0.5) * 0.12 }
      })
    return {
      blood: along(sinusoidAngles, BLOOD_CELLS, 0.05),
      bile: along(plates.filter((plate) => plate.from < 2).map((plate) => plate.angle), BILE_DROPS, 0.025),
    }
  }, [])
  const colors = useMemo(() => ({ fresh: new Color('#ff5a6a'), spent: new Color('#7a1f4a'), scratch: new Color() }), [])
  const matrix = useMemo(() => new Matrix4(), [])

  useFrame(() => {
    if (!blood.current || !bile.current) return
    routes.blood.forEach(({ angle, start, speed, height, side }, i) => {
      // 0 at the edge of the lobule, 1 at the central vein.
      const travelled = (start + motionTime.value * speed) % 1
      const radius = edgeAt(angle) - 0.5 - travelled * (edgeAt(angle) - 0.5 - VEIN_RADIUS)
      matrix.makeTranslation(Math.cos(angle + side / radius) * radius, height, Math.sin(angle + side / radius) * radius)
      blood.current!.setMatrixAt(i, matrix)
      // Blood darkens as it gives up its oxygen.
      blood.current!.setColorAt(i, colors.scratch.copy(colors.fresh).lerp(colors.spent, travelled))
    })
    routes.bile.forEach(({ angle, start, speed }, i) => {
      const travelled = (start + motionTime.value * speed) % 1
      const radius = VEIN_RADIUS + 0.6 + travelled * (edgeAt(angle) - 1.6 - VEIN_RADIUS)
      matrix.makeTranslation(Math.cos(angle) * radius, HEIGHT / 2 - 0.2, Math.sin(angle) * radius)
      bile.current!.setMatrixAt(i, matrix)
    })
    blood.current.instanceMatrix.needsUpdate = true
    bile.current.instanceMatrix.needsUpdate = true
    if (blood.current.instanceColor) blood.current.instanceColor.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={blood} args={[undefined, undefined, BLOOD_CELLS]} frustumCulled={false}>
        <icosahedronGeometry args={[0.1, 1]} />
        <OrganelleMaterial color="#ffffff" />
      </instancedMesh>
      <instancedMesh ref={bile} args={[undefined, undefined, BILE_DROPS]} frustumCulled={false}>
        <icosahedronGeometry args={[0.075, 1]} />
        <OrganelleMaterial color={BILE} />
      </instancedMesh>
    </>
  )
}

/** The vessels of a portal triad: a branch of the portal vein, of the hepatic artery, and a bile duct. */
function PortalTriad({ position }: { position: Vector3 }) {
  // The three sit side by side, turned to face the centre of the lobule.
  const inward = Math.atan2(position.z, position.x)
  const vessels = [
    { color: VEIN, radius: 0.62, at: [0, 0] },
    { color: ARTERY, radius: 0.24, at: [-0.75, 0.55] },
    { color: BILE, radius: 0.3, at: [-0.75, -0.55] },
  ]
  return (
    <group position={position} rotation-y={-inward}>
      {vessels.map(({ color, radius, at }) => (
        <mesh key={color} position={[at[0], 0, at[1]]} castShadow>
          <cylinderGeometry args={[radius, radius, HEIGHT + 0.5, 20]} />
          <OrganelleMaterial color={color} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * One liver lobule, seen from above and to one side. Hepatocytes are coloured by how
 * much of a chosen function they carry out, which depends on where along the plate they sit.
 */
export function LobuleScene() {
  return (
    <>
      <Hepatocytes />
      <Flows />
      <mesh castShadow>
        <cylinderGeometry args={[VEIN_RADIUS, VEIN_RADIUS, HEIGHT + 0.5, 32, 1, true]} />
        <OrganelleMaterial color={VEIN} />
      </mesh>
      {corners.map((corner, i) => (
        <PortalTriad key={i} position={corner} />
      ))}
      {/* The floor of the slab, and the lobule's outline on it. */}
      <mesh rotation-x={-Math.PI / 2} position-y={-HEIGHT / 2 - 0.05} receiveShadow>
        <circleGeometry args={[CORNER_RADIUS + 0.4, 6]} />
        <OrganelleMaterial color="#2a1836" roughness={0.9} />
      </mesh>
    </>
  )
}
