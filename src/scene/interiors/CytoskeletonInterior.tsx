import { Vector3 } from 'three'
import { useLabStore } from '../../labs/useLabStore'
import type { FocusTarget } from '../../state/useAtlasStore'
import { ActinLab } from '../labs/ActinLab'
import { MicrotubuleLab } from '../labs/MicrotubuleLab'
import { MotorLab } from '../labs/MotorLab'
import { StructureLab } from '../labs/StructureLab'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

// Reaction markers sit in two rows above the experiment: microtubule reactions on the
// left, actin reactions on the right.
const rows = (xs: number[]) => [1.6, 1.34].flatMap((y) => xs.map((x) => new Vector3(x, y, 0.1)))
const slots: Slots = {
  microtubule: rows([-1.35, -0.95, -0.55]),
  'actin-filament': rows([0.55, 0.95, 1.35]),
}

/**
 * The cytoskeleton's interior is a small laboratory: three live experiments on how
 * filaments grow, shrink and carry traffic, and a bench of real protein structures. The
 * lab panel chooses between them and sets the conditions.
 */
export function CytoskeletonInterior({ focus }: { focus: FocusTarget }) {
  const scene = useLabStore((state) => state.scene)

  return (
    <InteriorStage focus={focus} slots={slots} tilt={0.1}>
      {scene === 'microtubule' && <MicrotubuleLab />}
      {scene === 'actin' && <ActinLab />}
      {scene === 'motors' && <MotorLab />}
      {scene === 'structures' && <StructureLab />}
    </InteriorStage>
  )
}
