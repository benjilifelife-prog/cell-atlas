import { atlas } from '../data/loader'
import { useAtlasStore } from './useAtlasStore'

/**
 * The pathway whose route through the cell is drawn: the one the sidebar is filtered
 * to, or otherwise the one the open reaction belongs to.
 */
export function useActivePathwayId(): string | null {
  return useAtlasStore((state) => {
    if (state.filter.pathwayId) return state.filter.pathwayId
    const open = state.selectedReactionId ? atlas.reactionById.get(state.selectedReactionId) : undefined
    return open?.pathway ?? null
  })
}
