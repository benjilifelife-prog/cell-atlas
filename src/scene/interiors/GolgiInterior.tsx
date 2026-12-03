import { useMemo } from 'react'
import { MathUtils, Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { mergeParts } from '../geometry/parametric'
import { cisternaSection } from '../geometry/section'
import { mulberry32, randomRange } from '../geometry/seededRandom'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  lumen: '#6f4b12',
  cargo: '#ffe9b0',
}

// Five cisternae from the cis face (bottom, toward the ER) to the trans face (top).
const COUNT = 5
const SPACING = 0.32
const HALF_HEIGHT = 0.085
const WALL = 0.03
const BOW = 0.14
const DEPTH = 0.8

const cisternae = Array.from({ length: COUNT }, (_, i) => ({
  y: (i - (COUNT - 1) / 2) * SPACING,
  halfLength: MathUtils.lerp(1.15, 0.75, i / (COUNT - 1)),
}))

const inLumen = (cisterna: number, x: number) => new Vector3(x, cisternae[cisterna].y + BOW * x * x, 0.03)

const rng = mulberry32(93)
const vesicles = [
  // Budding from the rims of the cisternae.
  ...cisternae.flatMap(({ y, halfLength }) =>
    [1, -1].map((side) => {
      const x = side * (halfLength + randomRange(rng, 0.2, 0.32))
      return new Vector3(x, y + BOW * x * x, randomRange(rng, -0.4, -0.1))
    }),
  ),
  // Arriving from the ER below the cis face.
  ...Array.from({ length: 5 }, () => new Vector3(randomRange(rng, -0.9, 0.9), randomRange(rng, -1.2, -0.95), randomRange(rng, -0.5, -0.1))),
  // The trans-Golgi network: carriers sorted and leaving above the trans face.
  ...Array.from({ length: 9 }, () => new Vector3(randomRange(rng, -0.8, 0.8), randomRange(rng, 0.95, 1.4), randomRange(rng, -0.5, -0.1))),
]
const cargo = cisternae.flatMap((_, i) =>
  Array.from({ length: 6 }, () => inLumen(i, randomRange(rng, -0.65, 0.65)).setZ(-0.01)),
)

const slots: Slots = {
  'cis-cisterna': [inLumen(0, -0.5), inLumen(0, 0.5), inLumen(0, 0)],
  'medial-cisterna': [inLumen(2, -0.4), inLumen(2, 0.4), inLumen(2, 0)],
  'trans-cisterna': [inLumen(4, -0.3), inLumen(4, 0.3), inLumen(4, 0)],
  'trans-golgi-network': [new Vector3(-0.35, 1.1, 0.03), new Vector3(0.35, 1.2, 0.03)],
}

/**
 * A Golgi stack cut across. Proteins enter at the cis face and move up through the
 * cisternae, their sugar chains remodelled in each, before being sorted into carriers.
 */
export function GolgiInterior({ focus }: { focus: FocusTarget }) {
  const { membranes, lumens } = useMemo(() => {
    const sections = cisternae.map(({ y, halfLength }) => cisternaSection(halfLength, HALF_HEIGHT, WALL, BOW, DEPTH, y))
    return {
      membranes: mergeParts(sections.map((section) => section.membrane)),
      lumens: mergeParts(sections.map((section) => section.lumen)),
    }
  }, [])

  return (
    <InteriorStage focus={focus} slots={slots}>
      <mesh geometry={membranes} castShadow receiveShadow>
        <OrganelleMaterial color={palette.golgi} />
      </mesh>
      <mesh geometry={lumens}>
        <OrganelleMaterial color={colors.lumen} roughness={0.9} />
      </mesh>
      <InstancedSpheres points={vesicles} radius={0.1} color={palette.vesicle} drift={0.03} />
      <InstancedSpheres points={cargo} radius={0.035} color={colors.cargo} drift={0.012} />
    </InteriorStage>
  )
}
