import type { ComponentType } from 'react'
import type { Body } from '../cellLayout'
import { MitochondrionInterior } from './MitochondrionInterior'

/**
 * Detailed interior view per organelle id, shown in place of the organelle while it is
 * focused. Organelles without an entry keep their overview shape.
 */
export const interiors: Record<string, ComponentType<{ body: Body }>> = {
  mitochondrion: MitochondrionInterior,
}
