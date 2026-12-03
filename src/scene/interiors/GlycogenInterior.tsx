import { useMemo } from 'react'
import { Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { lump } from '../geometry/section'
import { mulberry32, randomUnitVector } from '../geometry/seededRandom'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { palette } from '../palette'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  glycogenin: '#b7c6ee',
  synthase: '#7fca55',
  phosphorylase: '#ee6f4e',
  branchingEnzyme: '#9aa8ff',
}

const BOND = 0.085
const CHAIN_LENGTH = 9
const MAX_DEPTH = 4
const GRANULE_RADIUS = 1.05

/**
 * Grows one glycogen particle: chains of glucose units that start at the glycogenin
 * protein in the centre and branch twice along their length. Returns every glucose unit
 * and the free (non-reducing) ends, which is where glucose is added and removed.
 */
function growGranule() {
  const rng = mulberry32(97)
  const units: Vector3[] = []
  const ends: Vector3[] = []

  const grow = (start: Vector3, heading: Vector3, depth: number) => {
    const at = start.clone()
    const direction = heading.clone()
    for (let i = 1; i <= CHAIN_LENGTH; i++) {
      direction.addScaledVector(randomUnitVector(rng), 0.18).normalize()
      at.addScaledVector(direction, BOND)
      if (at.length() > GRANULE_RADIUS) break
      units.push(at.clone())
      if (depth < MAX_DEPTH && (i === 4 || i === 8)) {
        grow(at, direction.clone().addScaledVector(randomUnitVector(rng), 1.5).normalize(), depth + 1)
      }
    }
    ends.push(at.clone())
  }

  for (let i = 0; i < 14; i++) grow(new Vector3(), randomUnitVector(rng), 0)
  return { units, ends }
}

const granule = growGranule()

// Free ends facing the viewer and well apart: one for each enzyme, the rest spare slots.
const frontEnds = granule.ends
  .filter((end) => end.z > 0.5)
  .sort((a, b) => b.z - a.z)
  .reduce<Vector3[]>((chosen, end) => (chosen.every((other) => other.distanceTo(end) > 0.45) ? [...chosen, end] : chosen), [])
  .slice(0, 5)

const slots: Slots = {
  'granule-surface': frontEnds.map((end) => end.clone().setZ(end.z + 0.18)),
}

/**
 * One glycogen particle: a ball of branched glucose chains around a glycogenin core.
 * The enzymes that build it up and break it down work at the free ends on its surface.
 */
export function GlycogenInterior({ focus }: { focus: FocusTarget }) {
  const enzyme = useMemo(() => lump([[0, 0, 0, 0.13], [0.1, 0.06, 0, 0.09], [-0.08, 0.07, 0.03, 0.08]]), [])
  const enzymeColors = [colors.synthase, colors.branchingEnzyme, colors.phosphorylase]

  return (
    <InteriorStage focus={focus} slots={slots} tilt={0.15}>
      <mesh>
        <icosahedronGeometry args={[0.16, 3]} />
        <OrganelleMaterial color={colors.glycogenin} />
      </mesh>
      <InstancedSpheres points={granule.units} radius={0.045} color={palette.glycogen} />
      {frontEnds.slice(0, 3).map((end, i) => (
        <mesh key={i} geometry={enzyme} position={end} castShadow>
          <OrganelleMaterial color={enzymeColors[i]} />
        </mesh>
      ))}
    </InteriorStage>
  )
}
