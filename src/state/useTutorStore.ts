import { create } from 'zustand'
import { useLabStore } from '../labs/useLabStore'
import { hasLocalServer } from '../lib/hosting'
import { askTutor, type TutorTurn, type ViewContext } from '../lib/tutor'
import { useAtlasStore } from './useAtlasStore'
import { useStudyStore } from './useStudyStore'
import { useViewStore } from './useViewStore'

/** A turn of the conversation as shown. Extends what is sent with how the answer ended. */
export interface ShownTurn extends TutorTurn {
  /** Set on an answer the model declined to give, or that failed; such turns are not sent back. */
  problem?: string
  /** Tokens of the atlas served from cache, of new input, and of output, for the curious. */
  usage?: { cached: number; input: number; output: number; model: string }
}

interface TutorState {
  turns: ShownTurn[]
  /** An answer is streaming in. */
  busy: boolean
  /** Whether the local server has an API key, once it has been asked. */
  keyFound: boolean | undefined
  ask: (question: string) => void
  stop: () => void
  clear: () => void
  checkKey: () => void
}

let inFlight: AbortController | undefined

/** What the student is looking at right now, as ids, to send with a question. */
function currentView(): ViewContext {
  const { focus, selectedReactionId } = useAtlasStore.getState()
  const { perturbationId, metabolicState } = useStudyStore.getState()
  const { view } = useViewStore.getState()
  const lab = useLabStore.getState()
  const inLab = focus?.organelleId === 'cytoskeleton'
  return {
    view,
    organelle: focus?.organelleId,
    reaction: selectedReactionId ?? undefined,
    perturbation: perturbationId ?? undefined,
    metabolicState: metabolicState ?? undefined,
    labTab: inLab ? lab.scene : undefined,
    structure: inLab && lab.scene === 'structures' ? lab.structureId : undefined,
  }
}

export const useTutorStore = create<TutorState>((set, get) => ({
  turns: [],
  busy: false,
  keyFound: undefined,
  ask: (question) => {
    const text = question.trim()
    if (!text || get().busy) return
    // Only exchanges that completed are sent back as history.
    const history = get().turns.filter((turn, i, all) => !turn.problem && !(turn.role === 'user' && all[i + 1]?.problem))
    const sent: TutorTurn[] = [...history.map(({ role, content }) => ({ role, content })), { role: 'user', content: text }]
    set((state) => ({ turns: [...state.turns, { role: 'user', content: text }, { role: 'assistant', content: '' }], busy: true }))
    const updateAnswer = (change: (answer: ShownTurn) => ShownTurn) =>
      set((state) => ({ turns: state.turns.map((turn, i) => (i === state.turns.length - 1 ? change(turn) : turn)) }))

    inFlight = new AbortController()
    void askTutor(
      sent,
      currentView(),
      (event) => {
        if (event.type === 'text') updateAnswer((answer) => ({ ...answer, content: answer.content + event.text }))
        // A declined answer may have partly arrived; what there is of it is not to be trusted.
        else if (event.type === 'declined') updateAnswer((answer) => ({ ...answer, content: '', problem: 'The model declined to answer this one. Try asking it another way.' }))
        else if (event.type === 'error') updateAnswer((answer) => ({ ...answer, problem: event.message }))
        else updateAnswer((answer) => ({ ...answer, usage: { cached: event.cached, input: event.input, output: event.output, model: event.model } }))
      },
      inFlight.signal,
    ).finally(() => {
      // An answer that was stopped, or that never produced anything, is not history.
      updateAnswer((answer) => (answer.content === '' && !answer.problem ? { ...answer, problem: 'No answer arrived.' } : answer))
      set({ busy: false })
    })
  },
  stop: () => inFlight?.abort(),
  clear: () => {
    inFlight?.abort()
    set({ turns: [], busy: false })
  },
  checkKey: () => {
    if (!hasLocalServer) return set({ keyFound: false })
    void fetch('/api/ask')
      .then((response) => (response.ok ? (response.json() as Promise<{ keyFound: boolean }>) : { keyFound: false }))
      .then(({ keyFound }) => set({ keyFound }))
      .catch(() => set({ keyFound: false }))
  },
}))
