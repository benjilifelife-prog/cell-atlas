import { create } from 'zustand'
import { type ReviewItem, reviewKey } from '../data/review'

interface ReviewState {
  /** The review screen stands in place of the sidebar. */
  open: boolean
  /** Which group of entries is listed: a pathway id, a kind of entry, or everything. */
  group: string
  hideVerified: boolean
  /** The entry laid open for checking. */
  expanded: string | null
  /** Counts up whenever a flag changes, so that anything showing a flag redraws. */
  version: number
  /** The entry whose flag is being written. */
  saving: string | null
  error: string | null
  setOpen: (open: boolean) => void
  set: (change: Partial<Pick<ReviewState, 'group' | 'hideVerified' | 'expanded'>>) => void
  /** Writes the flag to the entry's data file, then updates the entry in memory. */
  mark: (item: ReviewItem, verified: boolean) => Promise<void>
}

export const useReviewStore = create<ReviewState>((set) => ({
  open: false,
  // The cytoskeleton comes first: it is the newest material and the least checked.
  group: 'cytoskeleton-dynamics',
  hideVerified: false,
  expanded: null,
  version: 0,
  saving: null,
  error: null,
  setOpen: (open) => set({ open, error: null }),
  set: (change) => set(change),
  mark: async (item, verified) => {
    set({ saving: reviewKey(item), error: null })
    try {
      const response = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: item.kind, id: item.id, verified }),
      })
      const result = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'The change could not be saved.')
      item.entry.verified = verified
      set((state) => ({ saving: null, version: state.version + 1 }))
    } catch (error) {
      const offline = error instanceof TypeError
      set({
        saving: null,
        error: offline ? 'Could not reach the local server. Marking entries needs the atlas to be running under "npm run dev".' : (error as Error).message,
      })
    }
  },
}))
