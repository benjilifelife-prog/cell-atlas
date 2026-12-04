import { useMemo } from 'react'
import { Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { FlowingBeads } from '../FlowingBeads'
import { lump } from '../geometry/section'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  sinusoidalLipid: '#8fdcdc',
  canalicularLipid: '#b9e88f',
  tails: '#2a6670',
  tightJunction: '#e9eef7',
  signalLipid: '#ffd84d',
  sodiumPump: '#f2b24a',
  glucoseTransporter: '#9aa8ff',
  insulinReceptor: '#e0559a',
  insulin: '#ffd84d',
  kinases: '#7fca55',
  bileSaltPump: '#ee6f4e',
  sodium: '#ffe45c',
  potassium: '#c4a8ff',
  glucose: '#ffffff',
  bileSalt: '#c9f277',
}

// A strip of bilayer seen edge-on: outside the cell is up, the cytosol is down. The
// membrane runs along x; to the right of the tight junction it is canalicular.
const HALF_LENGTH = 1.65
const DEPTH = 0.78
const LEAFLET = 0.11
const JUNCTION = 0.8

// Where each protein crosses the membrane, as x positions.
const SODIUM_PUMP = -1.15
const GLUCOSE_TRANSPORTER = -0.5
const INSULIN_RECEPTOR = 0.18
const BILE_SALT_PUMP = 1.25
const proteins = [SODIUM_PUMP, GLUCOSE_TRANSPORTER, INSULIN_RECEPTOR, BILE_SALT_PUMP]

/** Lipid head groups of both leaflets, leaving gaps where proteins and the junction sit. */
function lipidHeads(from: number, to: number): Vector3[] {
  const heads: Vector3[] = []
  for (let x = from; x <= to; x += 0.095) {
    for (let z = -0.04; z >= -DEPTH; z -= 0.095) {
      const inProtein = z > -0.3 && proteins.some((at) => Math.abs(x - at) < 0.2)
      if (inProtein || Math.abs(x - JUNCTION) < 0.07) continue
      heads.push(new Vector3(x, LEAFLET, z), new Vector3(x, -LEAFLET, z))
    }
  }
  return heads
}

const sinusoidalHeads = lipidHeads(-HALF_LENGTH, JUNCTION)
const canalicularHeads = lipidHeads(JUNCTION, HALF_LENGTH)
// PIP₃: the lipid made by PI3-kinase in the inner leaflet, which recruits PDK1 and Akt.
const signalLipids = [0.42, 0.52, 0.62].map((x) => new Vector3(x, -LEAFLET, -0.04))

const Z = -0.12

/** Route straight through the membrane at x, in front of the protein there. `outward` is toward the outside of the cell. */
const crossingAt = (x: number, outward: boolean) => (t: number, target: Vector3) =>
  target.set(x, (outward ? t - 0.5 : 0.5 - t) * 1.1, 0.08)
const slots: Slots = {
  'sinusoidal-membrane': [SODIUM_PUMP, GLUCOSE_TRANSPORTER, INSULIN_RECEPTOR, -0.82].map((x) => new Vector3(x, 0, 0.12)),
  'canalicular-membrane': [BILE_SALT_PUMP, 1.5].map((x) => new Vector3(x, 0, 0.12)),
  'cytosolic-face': [0.45, 0.62, -0.1, -0.5, -0.66].map((x, i) => new Vector3(x, -0.42 - (i % 3) * 0.14, 0.12)),
}

/**
 * A strip of plasma membrane in cross-section, with the proteins that carry out its main
 * jobs: an ion pump, a glucose transporter, the insulin receptor and its kinases, and,
 * past the tight junction, a bile salt pump in the canalicular membrane.
 */
export function PlasmaMembraneInterior({ focus }: { focus: FocusTarget }) {
  const shapes = useMemo(
    () => ({
      // Membrane-spanning body with a larger ATP-binding domain in the cytosol.
      sodiumPump: lump([[SODIUM_PUMP, 0, Z, 0.17], [SODIUM_PUMP - 0.03, -0.27, Z, 0.21], [SODIUM_PUMP + 0.08, 0.2, Z, 0.11]]),
      // Two halves around a central channel.
      glucoseTransporter: lump([
        [GLUCOSE_TRANSPORTER - 0.09, 0.05, Z, 0.13],
        [GLUCOSE_TRANSPORTER + 0.09, 0.05, Z, 0.13],
        [GLUCOSE_TRANSPORTER - 0.08, -0.1, Z, 0.11],
        [GLUCOSE_TRANSPORTER + 0.08, -0.1, Z, 0.11],
      ]),
      // A dimer: insulin-binding domains outside, kinase domains inside.
      insulinReceptor: lump([
        [INSULIN_RECEPTOR - 0.13, 0.42, Z, 0.15],
        [INSULIN_RECEPTOR + 0.13, 0.42, Z, 0.15],
        [INSULIN_RECEPTOR - 0.07, 0.2, Z, 0.08],
        [INSULIN_RECEPTOR + 0.07, 0.2, Z, 0.08],
        [INSULIN_RECEPTOR - 0.07, 0, Z, 0.07],
        [INSULIN_RECEPTOR + 0.07, 0, Z, 0.07],
        [INSULIN_RECEPTOR - 0.11, -0.25, Z, 0.12],
        [INSULIN_RECEPTOR + 0.11, -0.25, Z, 0.12],
      ]),
      // PI3-kinase and PDK1, drawn to the inner leaflet.
      kinases: lump([[0.47, -0.3, Z, 0.11], [0.56, -0.42, Z, 0.09], [0.68, -0.28, Z, 0.08]]),
      // An ABC transporter: two membrane domains over two ATP-binding domains.
      bileSaltPump: lump([
        [BILE_SALT_PUMP - 0.09, 0.02, Z, 0.14],
        [BILE_SALT_PUMP + 0.09, 0.02, Z, 0.14],
        [BILE_SALT_PUMP - 0.1, -0.27, Z, 0.12],
        [BILE_SALT_PUMP + 0.1, -0.27, Z, 0.12],
      ]),
    }),
    [],
  )

  return (
    <InteriorStage focus={focus} slots={slots} tilt={0.45}>
      {/* The fatty-acid tails between the two leaflets. */}
      <mesh position={[0, 0, -DEPTH / 2 - 0.02]} receiveShadow>
        <boxGeometry args={[HALF_LENGTH * 2 + 0.08, LEAFLET * 1.5, DEPTH]} />
        <OrganelleMaterial color={colors.tails} roughness={0.8} />
      </mesh>
      <InstancedSpheres points={sinusoidalHeads} radius={0.045} color={colors.sinusoidalLipid} drift={0.012} />
      <InstancedSpheres points={canalicularHeads} radius={0.045} color={colors.canalicularLipid} drift={0.012} />
      <InstancedSpheres points={signalLipids} radius={0.055} color={colors.signalLipid} />
      {/* Tight junction: the seal between neighbouring cells that separates the two membrane domains. */}
      <mesh position={[JUNCTION, 0, -DEPTH / 2 - 0.02]}>
        <boxGeometry args={[0.07, LEAFLET * 3.4, DEPTH]} />
        <OrganelleMaterial color={colors.tightJunction} />
      </mesh>

      <mesh geometry={shapes.sodiumPump} castShadow>
        <OrganelleMaterial color={colors.sodiumPump} />
      </mesh>
      <mesh geometry={shapes.glucoseTransporter} castShadow>
        <OrganelleMaterial color={colors.glucoseTransporter} />
      </mesh>
      <mesh geometry={shapes.insulinReceptor} castShadow>
        <OrganelleMaterial color={colors.insulinReceptor} />
      </mesh>
      <mesh position={[INSULIN_RECEPTOR, 0.6, Z]}>
        <sphereGeometry args={[0.07, 14, 10]} />
        <OrganelleMaterial color={colors.insulin} />
      </mesh>
      <mesh geometry={shapes.kinases} castShadow>
        <OrganelleMaterial color={colors.kinases} />
      </mesh>
      <mesh geometry={shapes.bileSaltPump} castShadow>
        <OrganelleMaterial color={colors.bileSaltPump} />
      </mesh>

      {/* What each carrier moves: sodium out and potassium in, glucose in, bile salts out. */}
      <FlowingBeads count={3} radius={0.032} color={colors.sodium} speed={0.12} pathAt={crossingAt(SODIUM_PUMP - 0.07, true)} />
      <FlowingBeads count={2} radius={0.038} color={colors.potassium} speed={0.12} pathAt={crossingAt(SODIUM_PUMP + 0.08, false)} />
      <FlowingBeads count={3} radius={0.036} color={colors.glucose} speed={0.1} pathAt={crossingAt(GLUCOSE_TRANSPORTER, false)} />
      <FlowingBeads count={3} radius={0.036} color={colors.bileSalt} speed={0.1} pathAt={crossingAt(BILE_SALT_PUMP, true)} />
    </InteriorStage>
  )
}
