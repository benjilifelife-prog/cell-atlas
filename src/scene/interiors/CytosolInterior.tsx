import { useMemo } from 'react'
import { Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { lump } from '../geometry/section'
import { mulberry32, randomRange, type Rng } from '../geometry/seededRandom'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  smallProteins: '#8fb8d9',
  mediumProteins: '#b9a6e0',
  largeProteins: '#7fc7b0',
  proteasomeAlpha: '#9fb4e6',
  proteasomeBeta: '#5f79c4',
  proteasomeCap: '#c3d0f2',
  ubiquitin: '#ffd84d',
}

// The cytosol is crowded with protein. This slab of it sits behind the reaction markers.
const crowd = (rng: Rng, count: number) =>
  Array.from({ length: count }, () => new Vector3(randomRange(rng, -1.75, 1), randomRange(rng, -1.05, 1.05), randomRange(rng, -1.1, -0.3)))
const rng = mulberry32(95)
const smallProteins = crowd(rng, 80)
const mediumProteins = crowd(rng, 44)
const largeProteins = crowd(rng, 22)

const PROTEASOME = new Vector3(1.32, 0, -0.1)
const RING_HEIGHT = 0.12
// A chain of ubiquitins on a protein being fed into the proteasome.
const ubiquitinChain = [0, 1, 2, 3].map((i) => PROTEASOME.clone().add(new Vector3(-0.2 - i * 0.1, 0.72 + i * 0.08, 0.1)))

// Markers fill a grid row by row, reversing direction each row, so that the steps of one
// pathway run on from each other like text.
const COLUMNS = 6
const ROWS = 5
const grid = Array.from({ length: ROWS }, (_, row) =>
  Array.from({ length: COLUMNS }, (_, i) => {
    const column = row % 2 === 0 ? i : COLUMNS - 1 - i
    return new Vector3(-1.5 + column * 0.42, 0.84 - row * 0.42, 0)
  }),
).flat()

const slots: Slots = {
  cytosol: grid,
  proteasome: [new Vector3(0, 0.05, 0.28), new Vector3(0, 0.5, 0.2), new Vector3(0, -0.5, 0.2)].map((offset) =>
    offset.add(PROTEASOME),
  ),
}

/** The 26S proteasome: a barrel of four rings with a regulatory cap at each end. */
function Proteasome() {
  const cap = useMemo(() => lump([[0, 0, 0, 0.2], [0.12, 0.1, 0.03, 0.13], [-0.13, 0.08, -0.02, 0.12], [0, 0.2, 0, 0.12]]), [])
  return (
    <group position={PROTEASOME}>
      {[-1.5, -0.5, 0.5, 1.5].map((level) => (
        <mesh key={level} position-y={level * RING_HEIGHT} castShadow>
          <cylinderGeometry args={[0.22, 0.22, RING_HEIGHT * 0.9, 28]} />
          {/* The two outer rings are α subunits; the two inner rings are the catalytic β subunits. */}
          <OrganelleMaterial color={Math.abs(level) > 1 ? colors.proteasomeAlpha : colors.proteasomeBeta} />
        </mesh>
      ))}
      {[1, -1].map((end) => (
        <mesh key={end} geometry={cap} position-y={end * 0.42} scale-y={end} castShadow>
          <OrganelleMaterial color={colors.proteasomeCap} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * A magnified sample of cytosol: a crowd of soluble enzymes, with a proteasome to one
 * side. Most of the cell's central metabolism happens in this compartment.
 */
export function CytosolInterior({ focus }: { focus: FocusTarget }) {
  return (
    <InteriorStage focus={focus} slots={slots} tilt={0.12}>
      <InstancedSpheres points={smallProteins} radius={0.06} color={colors.smallProteins} drift={0.05} />
      <InstancedSpheres points={mediumProteins} radius={0.09} color={colors.mediumProteins} drift={0.035} />
      <InstancedSpheres points={largeProteins} radius={0.13} color={colors.largeProteins} drift={0.02} />
      <Proteasome />
      <InstancedSpheres points={ubiquitinChain} radius={0.055} color={colors.ubiquitin} />
    </InteriorStage>
  )
}
