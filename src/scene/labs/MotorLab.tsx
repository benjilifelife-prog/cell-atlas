import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group, Mesh } from 'three'
import { lab, type MotorSpec } from '../../labs/labData'
import { createWalker, SLOW_MOTION, stageOf, steppingRate, stepWalker, SWING, UNITS_PER_NM } from '../../labs/motorModel'
import { labReadout, useLabStore } from '../../labs/useLabStore'
import { useAtlasStore } from '../../state/useAtlasStore'
import { mulberry32 } from '../geometry/seededRandom'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { ACTIN_RADIUS, actinBeads, MICROTUBULE_RADIUS, microtubuleBeads } from './filaments'

const HALF_LENGTH = 1.5
/** How far along its track a motor walks before starting again from the other end. */
const REACH = 1.2
const HEAD_RADIUS = 0.07
const CARGO_RADIUS = 0.14
const STALK = 0.22

// One lane per motor, top to bottom. Plus ends and barbed ends are on the right.
const LANES: Record<string, number> = { kinesin: 0.5, dynein: -0.55, myosin5: -1.4 }
const tubulinColors = { alpha: '#c9d5e8', beta: '#8fa3c4' }
const actinColor = '#e59aa6'

const smooth = (t: number) => t * t * (3 - 2 * t)

/** One motor with its cargo, stepping along its lane. */
function Motor({ motor, seed }: { motor: MotorSpec; seed: number }) {
  const front = useRef<Mesh>(null)
  const rear = useRef<Mesh>(null)
  const load = useRef<Group>(null)
  const trackTop = LANES[motor.id] + (motor.track === 'microtubule' ? MICROTUBULE_RADIUS : ACTIN_RADIUS * 2)
  const standing = trackTop + HEAD_RADIUS * 0.8
  const sim = useMemo(() => ({ walker: createWalker(motor, -motor.direction * REACH), rng: mulberry32(seed) }), [motor, seed])

  useFrame((_, delta) => {
    if (!front.current || !rear.current || !load.current) return
    const { atp, analogue } = useLabStore.getState()
    const dt = useAtlasStore.getState().motion ? Math.min(delta, 0.05) : 0
    const { walker } = sim
    stepWalker(walker, motor, atp, analogue, dt, sim.rng)
    if (walker.front * motor.direction > REACH) walker.front = -motor.direction * REACH

    // Hand over hand: the rear head swings from one step behind the front head to one step ahead of it.
    const stride = motor.direction * walker.step * UNITS_PER_NM
    const swing = smooth(Math.min(1, walker.phase / SWING))
    const rearX = walker.front - stride + 2 * stride * swing
    front.current.position.set(walker.front, standing, 0.02)
    rear.current.position.set(rearX, standing + Math.sin(swing * Math.PI) * 0.12, 0.02)
    load.current.position.set((walker.front + rearX) / 2, standing, 0.02)

    const mean = motor.stepNm.reduce((sum, nm) => sum + nm, 0) / motor.stepNm.length
    labReadout.motors[motor.id] = { stage: stageOf(walker), speed: steppingRate(motor, atp, analogue) * mean }
  })

  return (
    <>
      {[front, rear].map((head, i) => (
        <mesh key={i} ref={head} castShadow>
          <icosahedronGeometry args={[HEAD_RADIUS, 2]} />
          <OrganelleMaterial color={motor.color} />
        </mesh>
      ))}
      <group ref={load}>
        <mesh position-y={STALK / 2}>
          <cylinderGeometry args={[0.018, 0.018, STALK, 8]} />
          <OrganelleMaterial color={motor.color} />
        </mesh>
        <mesh position-y={STALK + CARGO_RADIUS} castShadow>
          <icosahedronGeometry args={[CARGO_RADIUS, 3]} />
          <OrganelleMaterial color={palette.vesicle} />
        </mesh>
      </group>
    </>
  )
}

/**
 * Three motors on their tracks, to the same scale: kinesin-1 and dynein walking opposite
 * ways along microtubules, and myosin V striding along an actin filament. They run about
 * fifty times slower than life.
 */
export function MotorLab() {
  const tracks = useMemo(
    () => ({
      kinesin: microtubuleBeads(LANES.kinesin, -HALF_LENGTH, HALF_LENGTH),
      dynein: microtubuleBeads(LANES.dynein, -HALF_LENGTH, HALF_LENGTH),
      actin: actinBeads(LANES.myosin5 + ACTIN_RADIUS, -HALF_LENGTH, HALF_LENGTH),
    }),
    [],
  )

  return (
    <>
      {[tracks.kinesin, tracks.dynein].map(({ alpha, beta }, i) => (
        <group key={i}>
          <InstancedSpheres points={alpha} radius={0.046} color={tubulinColors.alpha} />
          <InstancedSpheres points={beta} radius={0.046} color={tubulinColors.beta} />
        </group>
      ))}
      <InstancedSpheres points={tracks.actin} radius={0.052} color={actinColor} />
      {lab.motors.motors.map((motor, i) => (
        <Motor key={motor.id} motor={motor} seed={21 + i} />
      ))}
    </>
  )
}

/** How many times slower than life the motors are shown. */
export const MOTOR_SLOWDOWN = Math.round(1 / SLOW_MOTION)
