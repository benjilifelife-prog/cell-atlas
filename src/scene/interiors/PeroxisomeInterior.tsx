import { Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { pointsInBowl, ringPoints } from '../geometry/section'
import { mulberry32 } from '../geometry/seededRandom'
import { InstancedSpheres } from '../organelles/InstancedSpheres'
import { palette } from '../palette'
import { CutSphere } from './CutSphere'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  lining: '#35591c',
  matrix: '#cdeea6',
  catalase: '#f4ffdc',
  importer: '#fff3a8',
}

const rng = mulberry32(83)
// A dense, finely granular matrix. Human peroxisomes have no crystalline core.
const matrixGranules = pointsInBowl(rng, 260, 0.86)
const catalase = pointsInBowl(rng, 16, 0.7)
// Protein-import machinery and fatty-acid transporters in the membrane.
const importers = ringPoints(1.02, [30, 100, 170, 250, 320], -0.02)

const slots: Slots = {
  membrane: ringPoints(0.965, [60, 210, 330, 140]),
  matrix: [
    new Vector3(-0.35, 0.3, -0.08),
    new Vector3(0.35, 0.3, -0.08),
    new Vector3(0.35, -0.3, -0.08),
    new Vector3(-0.35, -0.3, -0.08),
    new Vector3(0, 0, -0.08),
    new Vector3(0, 0.6, -0.08),
    new Vector3(0, -0.6, -0.08),
  ],
}

/** A peroxisome cut open: a single membrane around a dense matrix of oxidative enzymes. */
export function PeroxisomeInterior({ focus }: { focus: FocusTarget }) {
  return (
    <InteriorStage focus={focus} slots={slots}>
      <CutSphere membrane={palette.peroxisome} lining={colors.lining}>
        <InstancedSpheres points={matrixGranules} radius={0.03} color={colors.matrix} drift={0.012} />
        <InstancedSpheres points={catalase} radius={0.075} color={colors.catalase} drift={0.02} />
        <InstancedSpheres points={importers} radius={0.06} color={colors.importer} />
      </CutSphere>
    </InteriorStage>
  )
}
