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
  lining: '#5c1a3c',
  hydrolase: '#ffc4de',
  substrate: '#ff8fbd',
  innerVesicle: '#f3a9cb',
  protonPump: '#ffe9a8',
}

const rng = mulberry32(81)
const hydrolases = pointsInBowl(rng, 46, 0.82)
const substrates = pointsInBowl(rng, 22, 0.75)
// Vesicles that budded into the lumen and are being digested.
const innerVesicles = [new Vector3(-0.4, 0.3, -0.3), new Vector3(0.35, -0.2, -0.35), new Vector3(0.1, 0.5, -0.45)]
// Heads of the V-type ATPase, standing off the cytosolic side of the membrane.
const protonPumps = ringPoints(1.09, [15, 45, 75, 105, 135, 165, 200, 235, 270, 305, 340], -0.02)

const slots: Slots = {
  membrane: ringPoints(0.965, [45, 200, 320, 135]),
  lumen: [
    new Vector3(-0.3, -0.25, -0.08),
    new Vector3(0.4, 0.3, -0.08),
    new Vector3(0, -0.55, -0.08),
    new Vector3(-0.5, 0.35, -0.08),
    new Vector3(0.5, -0.3, -0.08),
    new Vector3(0, 0.1, -0.08),
  ],
}

/** A lysosome cut open: proton pumps in the membrane, and the acid lumen full of hydrolases at work. */
export function LysosomeInterior({ focus }: { focus: FocusTarget }) {
  return (
    <InteriorStage focus={focus} slots={slots}>
      <CutSphere membrane={palette.lysosome} lining={colors.lining}>
        <InstancedSpheres points={hydrolases} radius={0.06} color={colors.hydrolase} drift={0.035} />
        <InstancedSpheres points={substrates} radius={0.09} color={colors.substrate} drift={0.025} />
        <InstancedSpheres points={innerVesicles} radius={0.17} color={colors.innerVesicle} drift={0.02} />
        <InstancedSpheres points={protonPumps} radius={0.055} color={colors.protonPump} />
      </CutSphere>
    </InteriorStage>
  )
}
