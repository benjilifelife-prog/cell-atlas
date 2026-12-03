import { useAtlasStore } from '../../state/useAtlasStore'
import { interiors } from './registry'

/** The interior view of whichever organelle is focused, if any. */
export function FocusedInterior() {
  const focus = useAtlasStore((state) => state.focus)
  const interior = focus && interiors[focus.organelleId]
  if (!interior) return null

  // Keyed so that moving to another copy of the same organelle starts a fresh view.
  return <interior.Component key={`${focus.organelleId}:${focus.instance}`} focus={focus} />
}
