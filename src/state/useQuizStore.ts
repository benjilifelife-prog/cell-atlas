import { create } from 'zustand'
import { atlas } from '../data/loader'
import { study } from '../data/study'
import { makeQuestion, type Question } from '../lib/quiz'
import { isFiltering, searchReactions } from '../lib/search'
import { useAtlasStore } from './useAtlasStore'
import { useStudyStore } from './useStudyStore'

interface QuizState {
  question: Question | null
  /** The option picked for the current question, once answered. */
  chosenId: string | null
  right: number
  asked: number
  streak: number
  next: () => void
  answer: (optionId: string) => void
  /** A click on an organelle in the cell. Returns true if it was taken as the answer to a location question. */
  takeLocationAnswer: (organelleId: string) => boolean
}

/** The reactions questions are drawn from: those matching the sidebar's filter, or all of them. */
export function quizPool() {
  const { filter } = useAtlasStore.getState()
  const matches = isFiltering(filter) ? searchReactions(atlas, filter) : atlas.reactions
  return matches.length > 0 ? matches : atlas.reactions
}

export const useQuizStore = create<QuizState>((set, get) => ({
  question: null,
  chosenId: null,
  right: 0,
  asked: 0,
  streak: 0,
  next: () => {
    const question = makeQuestion(atlas, quizPool(), study.perturbations, Math.random, get().question ?? undefined)
    // A location question is answered by clicking in the whole cell.
    if (question.kind === 'location') useAtlasStore.getState().clearFocus()
    set({ question, chosenId: null })
  },
  answer: (optionId) =>
    set((state) => {
      if (!state.question || state.chosenId !== null) return state
      const correct = optionId === state.question.answerId
      return {
        chosenId: optionId,
        asked: state.asked + 1,
        right: state.right + (correct ? 1 : 0),
        streak: correct ? state.streak + 1 : 0,
      }
    }),
  takeLocationAnswer: (organelleId) => {
    const { question, chosenId, answer } = get()
    if (useStudyStore.getState().mode !== 'quiz' || question?.kind !== 'location' || chosenId !== null) return false
    answer(organelleId)
    return true
  },
}))
