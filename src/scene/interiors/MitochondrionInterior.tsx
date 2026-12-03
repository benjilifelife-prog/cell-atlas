import type { FocusTarget } from '../../state/useAtlasStore'
import { mitochondria } from '../cellLayout'
import { mitochondrionInterior } from '../geometry/mitochondrion'
import { InteriorStage } from './InteriorStage'
import { MitochondrionModel } from './MitochondrionModel'

/**
 * The focused mitochondrion, opened up. It starts in the orientation the closed organelle
 * had in the cell and turns to lie across the screen, cut face toward the camera.
 */
export function MitochondrionInterior({ focus }: { focus: FocusTarget }) {
  const body = mitochondria[focus.instance]
  const parts = mitochondrionInterior()

  return (
    <InteriorStage focus={focus} slots={parts.anchorSlots} scale={body.scale} from={body.quaternion} lengthwise tilt={0.42}>
      <MitochondrionModel parts={parts} />
    </InteriorStage>
  )
}
