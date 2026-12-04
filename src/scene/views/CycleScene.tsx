import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { CatmullRomCurve3, type Group, type InstancedMesh, MathUtils, Matrix4, type Mesh, TubeGeometry, Vector3 } from 'three'
import { create } from 'zustand'
import { cellCycle, type ConditionId, type LesionId } from '../../data/cellcycle'
import { useAtlasStore } from '../../state/useAtlasStore'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { anchorPosition } from '../screenAnchors'
import { advance, type Conditions, type CycleState, cyclinLevels, gateAt, gates, type Lesions, newCycle, phaseSpans } from './cycleModel'

const RADIUS = 7
/** Seconds for one trip round the cycle. */
const LAP = 34
const SAMPLES = 160
const CELL = 0.72
const GATE_COLORS = { open: '#6ff2a8', shut: '#ff2b4a', unsafe: '#ffb000' }

interface CycleControls {
  conditions: Conditions
  lesions: Lesions
  playing: boolean
  toggleCondition: (id: ConditionId) => void
  toggleLesion: (id: LesionId) => void
  setPlaying: (playing: boolean) => void
}

export const useCycleStore = create<CycleControls>((set) => ({
  conditions: Object.fromEntries(cellCycle.conditions.map((condition) => [condition.id, condition.default])) as Conditions,
  lesions: Object.fromEntries(cellCycle.lesions.map((lesion) => [lesion.id, false])) as Lesions,
  playing: true,
  toggleCondition: (id) => set((state) => ({ conditions: { ...state.conditions, [id]: !state.conditions[id] } })),
  toggleLesion: (id) => set((state) => ({ lesions: { ...state.lesions, [id]: !state.lesions[id] } })),
  setPlaying: (playing) => set({ playing }),
}))

/** Where the cell is in the cycle. The scene advances it; the panel reads it. */
export const cycleClock: { state: CycleState } = { state: newCycle() }

/** A point on the ring: the cycle starts at the far side and runs clockwise seen from above. */
function onRing(position: number, radius = RADIUS, height = 0): Vector3 {
  const angle = position * Math.PI * 2
  return new Vector3(Math.sin(angle) * radius, height, -Math.cos(angle) * radius)
}

// Fixed points for labels.
for (const span of phaseSpans) anchorPosition(`cycle:${span.id}`).copy(onRing((span.from + span.to) / 2, RADIUS + 1.3, 0.3))
for (const transition of cellCycle.transitions) anchorPosition(`cycle:${transition.id}`).copy(onRing(gateAt[transition.id], RADIUS - 0.2, 1.7))
const G0_PLACE = onRing(gateAt.start - 0.03, RADIUS + 3.1, 0.75)
anchorPosition('cycle:g0').copy(G0_PLACE).setY(1.7)

/** The four phases as arcs of a ring, each as long as the phase lasts. */
function PhaseRing() {
  const arcs = useMemo(
    () =>
      phaseSpans.map((span) => {
        const points = Array.from({ length: 40 }, (_, i) => onRing(span.from + ((span.to - span.from) * i) / 39))
        return new TubeGeometry(new CatmullRomCurve3(points), 80, 0.2, 10)
      }),
    [],
  )
  return (
    <>
      {arcs.map((arc, i) => (
        <mesh key={phaseSpans[i].id} geometry={arc} receiveShadow>
          <OrganelleMaterial color={cellCycle.phases[i].color} />
        </mesh>
      ))}
    </>
  )
}

/** How much of each cyclin there is round the cycle, as four concentric fences inside the ring. */
function CyclinFences() {
  const mitogens = useCycleStore((state) => state.conditions.mitogens)
  const meshes = useRef<(InstancedMesh | null)[]>([])

  useLayoutEffect(() => {
    const matrix = new Matrix4()
    const conditions = { ...useCycleStore.getState().conditions, mitogens }
    cellCycle.cyclins.forEach((cyclin, k) => {
      const mesh = meshes.current[k]
      if (!mesh) return
      for (let i = 0; i < SAMPLES; i++) {
        const position = i / SAMPLES
        // The G1 cyclin does not change round the cycle, so its fence is kept low and out of the way.
        const height = 0.04 + cyclinLevels(position, conditions)[cyclin.id] * (cyclin.id === 'g1' ? 0.3 : 1.1)
        const place = onRing(position, RADIUS - 0.9 - k * 0.7, height / 2)
        matrix.makeRotationY(-position * Math.PI * 2).setPosition(place)
        matrix.scale(new Vector3(1, height, 1))
        mesh.setMatrixAt(i, matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    })
  }, [mitogens])

  return (
    <>
      {cellCycle.cyclins.map((cyclin, k) => (
        <instancedMesh
          key={cyclin.id}
          ref={(mesh) => {
            meshes.current[k] = mesh
          }}
          args={[undefined, undefined, SAMPLES]}
          frustumCulled={false}
        >
          <boxGeometry args={[(Math.PI * 2 * (RADIUS - 0.9 - k * 0.7)) / SAMPLES + 0.01, 1, 0.14]} />
          <OrganelleMaterial color={cyclin.color} opacity={0.82} />
        </instancedMesh>
      ))}
    </>
  )
}

/** The three gates: green when the cell may pass, red when it may not, amber when it passes only because a safeguard is missing. */
function Gates() {
  const conditions = useCycleStore((state) => state.conditions)
  const lesions = useCycleStore((state) => state.lesions)
  const state = gates(conditions, lesions)

  return (
    <>
      {cellCycle.transitions.map((transition) => {
        const gate = state[transition.id]
        const color = !gate.open ? GATE_COLORS.shut : gate.unsafe ? GATE_COLORS.unsafe : GATE_COLORS.open
        const position = gateAt[transition.id]
        return (
          <group key={transition.id} position={onRing(position)} rotation-y={-position * Math.PI * 2}>
            {[-0.62, 0.62].map((offset) => (
              <mesh key={offset} position={[0, 0.65, offset]}>
                <cylinderGeometry args={[0.07, 0.07, 1.3, 10]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} />
              </mesh>
            ))}
            {/* The bar lifts out of the way when the gate is open. */}
            <mesh position={[0, gate.open ? 1.3 : 0.55, 0]}>
              <boxGeometry args={[0.1, 0.12, 1.3]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} />
            </mesh>
          </group>
        )
      })}
    </>
  )
}

/** The cell itself, travelling round the ring, growing as it goes and dividing at the end of M. */
function TravellingCell() {
  const group = useRef<Group>(null)
  const body = useRef<Mesh>(null)
  const twin = useRef<Mesh>(null)
  const nucleus = useRef<Mesh>(null)
  const place = useMemo(() => new Vector3(), [])
  const mitosis = phaseSpans.find((span) => span.id === 'm')!

  useFrame((_, delta) => {
    if (!group.current || !body.current || !twin.current || !nucleus.current) return
    const { conditions, lesions, playing } = useCycleStore.getState()
    if (playing && useAtlasStore.getState().motion) {
      cycleClock.state = advance(cycleClock.state, Math.min(delta, 0.1) / LAP, conditions, lesions)
    }
    const { position, inG0 } = cycleClock.state

    // A resting cell sits in a bay beside the ring.
    place.copy(inG0 ? G0_PLACE : onRing(position, RADIUS, 0.75))
    group.current.position.lerp(place, 1 - Math.exp(-6 * delta))
    group.current.rotation.y = -position * Math.PI * 2

    // The cell doubles in volume over the cycle, so its radius grows by a quarter.
    const size = CELL * (1 + 0.26 * position)
    // From anaphase on it pulls apart into two.
    const parting = MathUtils.smoothstep(position, gateAt.spindle, mitosis.to)
    const half = size * MathUtils.lerp(1, 0.8, parting)
    body.current.scale.setScalar(half)
    twin.current.scale.setScalar(half)
    body.current.position.x = parting * half * 0.9
    twin.current.position.x = -parting * half * 0.9
    twin.current.visible = parting > 0.02
    // The nuclear envelope is gone from prometaphase until the end of mitosis.
    nucleus.current.visible = position < mitosis.from + (mitosis.to - mitosis.from) * 0.25
  })

  return (
    <group ref={group} position={onRing(0, RADIUS, 0.75)}>
      {[body, twin].map((half, i) => (
        <mesh key={i} ref={half} castShadow>
          <icosahedronGeometry args={[1, 4]} />
          <OrganelleMaterial color={palette['plasma-membrane']} opacity={0.55} roughness={0.3} />
        </mesh>
      ))}
      <mesh ref={nucleus}>
        <icosahedronGeometry args={[CELL * 0.48, 3]} />
        <OrganelleMaterial color={palette.nucleus} />
      </mesh>
    </group>
  )
}

/**
 * The cell cycle as a ring that a cell travels round, with a gate at each of the three
 * transitions. The fences inside the ring show the cyclins rising and falling. Changing
 * the conditions in the panel opens and shuts the gates.
 */
export function CycleScene() {
  return (
    <>
      <PhaseRing />
      <CyclinFences />
      <Gates />
      <TravellingCell />
      {/* The bay where a resting cell waits. */}
      <mesh position={[G0_PLACE.x, 0, G0_PLACE.z]} rotation-x={-Math.PI / 2} receiveShadow>
        <ringGeometry args={[0.95, 1.15, 40]} />
        <OrganelleMaterial color="#8fa3c4" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.25} receiveShadow>
        <circleGeometry args={[RADIUS + 4.6, 64]} />
        <OrganelleMaterial color="#1b1438" roughness={0.9} />
      </mesh>
    </>
  )
}
