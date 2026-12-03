import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CatmullRomCurve3, type Group, TubeGeometry, Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { motionTime } from '../motion'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  alphaTubulin: '#c9d5e8',
  betaTubulin: '#8fa3c4',
  actin: '#e59aa6',
  kinesin: '#ffd84d',
}

const HALF_LENGTH = 1.5

// Microtubule: a hollow tube of 13 protofilaments, each a row of alternating α- and β-tubulin.
const PROTOFILAMENTS = 13
const TUBULIN = 0.085
const MICROTUBULE_RADIUS = 0.2
const MICROTUBULE_Y = 0.15
const tubulins = Array.from({ length: PROTOFILAMENTS }, (_, filament) => {
  const angle = (filament / PROTOFILAMENTS) * Math.PI * 2
  // Neighbouring protofilaments are offset, which gives the lattice its shallow helix.
  const offset = (filament / PROTOFILAMENTS) * TUBULIN * 1.5
  return Array.from({ length: Math.floor((HALF_LENGTH * 2) / TUBULIN) }, (_, i) => ({
    alpha: i % 2 === 0,
    position: new Vector3(
      -HALF_LENGTH + offset + i * TUBULIN,
      MICROTUBULE_Y + MICROTUBULE_RADIUS * Math.cos(angle),
      MICROTUBULE_RADIUS * Math.sin(angle),
    ),
  }))
}).flat()
const alphaTubulins = tubulins.filter((tubulin) => tubulin.alpha).map((tubulin) => tubulin.position)
const betaTubulins = tubulins.filter((tubulin) => !tubulin.alpha).map((tubulin) => tubulin.position)

// Actin filament: two strands of subunits twisted around each other.
const ACTIN_Y = -0.75
const ACTIN_TURN = (-166 * Math.PI) / 180
const actinSubunits = Array.from({ length: 52 }, (_, i) => {
  const angle = i * ACTIN_TURN
  return new Vector3(-1.4 + i * 0.055, ACTIN_Y + 0.05 * Math.cos(angle), 0.05 * Math.sin(angle))
})

// Kinesin: two motor heads on the microtubule, a stalk, and the vesicle it carries.
const MICROTUBULE_TOP = MICROTUBULE_Y + MICROTUBULE_RADIUS
const kinesinHeads = [-0.09, 0.08].map((x) => new Vector3(x, MICROTUBULE_TOP + 0.07, 0.03))
const CARGO = new Vector3(0.25, 1.1, 0)
// How far either side of the middle the motor travels before starting again, and how fast.
const WALK_REACH = 1.1
const WALKS_PER_SECOND = 0.045

const slots: Slots = {
  microtubule: [
    new Vector3(0, MICROTUBULE_TOP + 0.07, 0.2),
    new Vector3(1.3, MICROTUBULE_Y, 0.32),
    new Vector3(-1.2, MICROTUBULE_Y, 0.32),
  ],
  'actin-filament': [new Vector3(0, ACTIN_Y, 0.2), new Vector3(0.9, ACTIN_Y, 0.2)],
}

/**
 * Two of the cell's filament systems at molecular scale: a microtubule with a kinesin
 * motor walking along it, pulling a vesicle, and below it an actin filament.
 */
export function CytoskeletonInterior({ focus }: { focus: FocusTarget }) {
  const stalk = useMemo(() => {
    const path = [new Vector3(0, MICROTUBULE_TOP + 0.1, 0.03), new Vector3(-0.05, 0.6, 0.03), new Vector3(0.12, 0.85, 0.02)]
    return new TubeGeometry(new CatmullRomCurve3(path), 20, 0.02, 6)
  }, [])
  const motor = useRef<Group>(null)

  useFrame(() => {
    if (!motor.current) return
    // Toward the plus end of the microtubule, starting again once it gets there.
    const along = (motionTime.value * WALKS_PER_SECOND) % 1
    motor.current.position.x = (along * 2 - 1) * WALK_REACH
  })

  return (
    <InteriorStage focus={focus} slots={slots} tilt={0.2}>
      <InstancedSpheres points={alphaTubulins} radius={0.046} color={colors.alphaTubulin} />
      <InstancedSpheres points={betaTubulins} radius={0.046} color={colors.betaTubulin} />
      <InstancedSpheres points={actinSubunits} radius={0.052} color={colors.actin} />
      <group ref={motor}>
        <InstancedSpheres points={kinesinHeads} radius={0.075} color={colors.kinesin} />
        <mesh geometry={stalk}>
          <OrganelleMaterial color={colors.kinesin} />
        </mesh>
        <mesh position={CARGO} castShadow>
          <icosahedronGeometry args={[0.3, 3]} />
          <OrganelleMaterial color={palette.vesicle} />
        </mesh>
      </group>
    </InteriorStage>
  )
}
