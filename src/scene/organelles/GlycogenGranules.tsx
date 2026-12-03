import { useMemo } from 'react'
import { useCellEffect, useStudyStore } from '../../state/useStudyStore'
import { glycogenGranules } from '../cellLayout'
import { ParticleSwarm } from './ParticleSwarm'

// Share of the granules drawn, and their size, for each condition of the cell.
const STORES = {
  overload: { share: 1, radius: 0.11 },
  fed: { share: 1, radius: 0.075 },
  neutral: { share: 0.7, radius: 0.065 },
  fasted: { share: 0.2, radius: 0.055 },
}

/**
 * The cell's glycogen store. It fills after a meal, empties during a fast, and overfills
 * in the storage diseases where glycogen cannot be broken down or glucose cannot leave.
 */
export function GlycogenGranules() {
  const overload = useCellEffect('glycogen-overload')
  const state = useStudyStore((s) => s.metabolicState)
  const { share, radius } = STORES[overload ? 'overload' : (state ?? 'neutral')]
  // Thin the store evenly through the cell rather than emptying one region.
  const points = useMemo(() => glycogenGranules.filter((_, i) => (i * 7919) % 100 < share * 100), [share])

  return <ParticleSwarm id="glycogen" points={points} radius={radius} drift={0.02} />
}
