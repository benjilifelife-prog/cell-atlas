import { useMemo } from 'react'
import { Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { FlowingBeads } from '../FlowingBeads'
import { mergeParts } from '../geometry/parametric'
import { cisternaSection } from '../geometry/section'
import { mulberry32, randomRange } from '../geometry/seededRandom'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  lumen: '#103f63',
  largeSubunit: '#eadcbd',
  smallSubunit: '#c9a96b',
  nascentChain: '#ffd98a',
  foldedProtein: '#9fd6ff',
}

// Three stacked cisternae, each a flat sac seen in cross-section.
const HALF_LENGTH = 1.15
const HALF_HEIGHT = 0.12
const WALL = 0.035
const BOW = 0.05
const DEPTH = 0.9
const HEIGHTS = [0, 0.62, -0.62]

/** y of a cisterna's membrane at x; `side` is +1 for its upper face and -1 for its lower. */
const surface = (x: number, height: number, side: number) => height + BOW * x * x + side * HALF_HEIGHT
const lumenCentre = (x: number, height: number) => new Vector3(x, height + BOW * x * x, 0.03)

// Ribosomes stud both cytosolic faces. Rows on facing surfaces are offset so they interleave.
const ribosomes = HEIGHTS.flatMap((height) =>
  [1, -1].flatMap((side) =>
    [-0.08, -0.38, -0.68].flatMap((z) =>
      Array.from({ length: 7 }, (_, i) => {
        const x = -0.9 + i * 0.3 + (side === 1 ? 0 : 0.15)
        return { x, z, side, membrane: surface(x, height, side) }
      }),
    ),
  ),
)
const largeSubunits = ribosomes.map(({ x, z, side, membrane }) => new Vector3(x, membrane + side * 0.075, z))
const smallSubunits = ribosomes.map(({ x, z, side, membrane }) => new Vector3(x, membrane + side * 0.2, z))

// Where new protein chains thread from a ribosome through the membrane into the lumen.
const TRANSLOCATION_SITES = [-0.6, 0, 0.6]
const nascentChainAt = (x: number) => (t: number, target: Vector3) =>
  target.set(x + 0.03 * Math.sin(t * 15), surface(x, 0, 1) + 0.06 - t * 0.24, -0.02)

const foldedProteins = (() => {
  const rng = mulberry32(91)
  return HEIGHTS.flatMap((height) =>
    Array.from({ length: 9 }, () => {
      const x = randomRange(rng, -1.05, 1.05)
      return new Vector3(x, height + BOW * x * x + randomRange(rng, -0.04, 0.04), randomRange(rng, -0.03, 0.01))
    }),
  )
})()

const slots: Slots = {
  // Beside ribosomes at the cut face.
  'cytosolic-face': [-0.6, 0.6, 0].map((x) => new Vector3(x, surface(x, 0, 1) + 0.3, 0.03)),
  // In the membrane itself, starting where the nascent chains cross it.
  membrane: [
    ...[-0.6, 0.6].map((x) => new Vector3(x, surface(x, 0, 1) - WALL / 2, 0.03)),
    ...[-0.3, 0.3].map((x) => new Vector3(x, surface(x, HEIGHTS[1], -1) + WALL / 2, 0.03)),
    ...[-0.3, 0.3].map((x) => new Vector3(x, surface(x, HEIGHTS[2], 1) - WALL / 2, 0.03)),
  ],
  lumen: [
    lumenCentre(-0.3, 0),
    lumenCentre(0.3, 0),
    lumenCentre(0, HEIGHTS[1]),
    lumenCentre(0, HEIGHTS[2]),
    lumenCentre(-0.75, HEIGHTS[1]),
    lumenCentre(0.75, HEIGHTS[2]),
  ],
}

/**
 * A stack of rough ER cisternae cut across. Ribosomes on the cytosolic faces feed new
 * protein chains through the membrane into the lumen, where they fold.
 */
export function RoughErInterior({ focus }: { focus: FocusTarget }) {
  const { membranes, lumens } = useMemo(() => {
    const sections = HEIGHTS.map((y) => cisternaSection(HALF_LENGTH, HALF_HEIGHT, WALL, BOW, DEPTH, y))
    return {
      membranes: mergeParts(sections.map((section) => section.membrane)),
      lumens: mergeParts(sections.map((section) => section.lumen)),
    }
  }, [])

  return (
    <InteriorStage focus={focus} slots={slots}>
      <mesh geometry={membranes} castShadow receiveShadow>
        <OrganelleMaterial color={palette['rough-er']} />
      </mesh>
      <mesh geometry={lumens}>
        <OrganelleMaterial color={colors.lumen} roughness={0.9} />
      </mesh>
      <InstancedSpheres points={largeSubunits} radius={0.075} color={colors.largeSubunit} />
      <InstancedSpheres points={smallSubunits} radius={0.055} color={colors.smallSubunit} />
      {TRANSLOCATION_SITES.map((x) => (
        <FlowingBeads key={x} count={8} radius={0.02} color={colors.nascentChain} speed={0.07} pathAt={nascentChainAt(x)} />
      ))}
      <InstancedSpheres points={foldedProteins} radius={0.045} color={colors.foldedProtein} drift={0.012} />
    </InteriorStage>
  )
}
