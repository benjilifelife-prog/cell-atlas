import { useMemo } from 'react'
import type { FocusTarget } from '../../state/useAtlasStore'
import { NUCLEUS } from '../cellLayout'
import { ReactionNodes } from '../reactions/ReactionNodes'
import { onCutFaces } from './cutFaces'
import { markerRadius, placeReactions, type Slots } from './placeReactions'
import { SlotMarkers } from './SlotMarkers'

const onFace = ([u, v]: number[]) => onCutFaces(NUCLEUS.center, NUCLEUS.radius, u, v, 0.07)

// Positions on the painted cross-section, clear of the nucleolus at its centre. Slots
// alternate between the two cut faces so both get used.
const slots: Slots = {
  // In the pale euchromatin, where genes are read and DNA is copied.
  chromatin: [
    [0.56, 0.44],
    [-0.56, 0.44],
    [0.68, 0.08],
    [-0.68, 0.08],
    [0.58, -0.32],
    [-0.58, -0.32],
    [0.32, 0.68],
    [-0.32, 0.68],
    [0.8, 0.3],
    [-0.8, 0.3],
    [0.82, -0.14],
    [-0.82, -0.14],
    [0.12, 0.82],
    [-0.12, 0.82],
    [0.36, 0.44],
    [-0.36, 0.44],
  ].map(onFace),
  // In the spaces between chromatin, where RNA is processed.
  nucleoplasm: [
    [0.4, -0.6],
    [-0.4, -0.6],
    [0.14, -0.76],
    [-0.14, -0.76],
    [0.44, 0.2],
    [-0.44, 0.2],
    [0.46, -0.12],
    [-0.46, -0.12],
    [0.24, -0.46],
    [-0.24, -0.46],
    [0.64, -0.58],
    [-0.64, -0.58],
  ].map(onFace),
  // On the envelope at the rim of the cut, where the pores are.
  'nuclear-envelope': [
    [0.69, 0.68],
    [-0.69, 0.68],
    [0.9, -0.36],
    [-0.9, -0.36],
  ].map(onFace),
}

/**
 * The nucleus is already drawn cut open, so its interior view adds only the reaction
 * markers, placed on the two cut faces.
 */
export function NucleusInterior({ focus }: { focus: FocusTarget }) {
  const placed = useMemo(() => placeReactions('nucleus', slots), [])
  const radius = markerRadius(focus.radius)

  return (
    <>
      <ReactionNodes placed={placed} radius={radius} />
      <SlotMarkers slots={slots} radius={radius} />
    </>
  )
}
