import { create } from 'zustand'
import { lectureById, lectureReactions } from '../data/course'
import { atlas } from '../data/loader'
import { study } from '../data/study'
import { courseQuestion, makeQuestion, type Question } from '../lib/quiz'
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
  /** When set, questions are drawn from this lecture: its own questions, and the reactions it touches. */
  lectureId: string | null
  /** Lecture questions already put, so that all are seen before any repeats. */
  seen: Set<string>
  setLecture: (lectureId: string | null) => void
  next: () => void
  answer: (optionId: string) => void
  /** A click on an organelle in the cell. Returns true if it was taken as the answer to a location question. */
  takeLocationAnswer: (organelleId: string) => boolean
}

/** The reactions questions are drawn from: a lecture's, else those matching the sidebar's filter, else all of them. */
export function quizPool() {
  const lecture = lectureById.get(useQuizStore.getState().lectureId ?? '')
  if (lecture) return lectureReactions(lecture)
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
  lectureId: null,
  seen: new Set(),
  setLecture: (lectureId) => set({ lectureId, seen: new Set(), question: null, chosenId: null }),
  next: () => {
    const lecture = lectureById.get(get().lectureId ?? '')
    // Two in three of a lecture's questions are its own; the rest are generated from the reactions it covers.
    let own = lecture && Math.random() < 0.67 ? courseQuestion(lecture, Math.random, get().seen) : undefined
    if (lecture && !own && get().seen.size >= lecture.questions.length) {
      // Every one has been asked: start the set again.
      set({ seen: new Set() })
      own = Math.random() < 0.67 ? courseQuestion(lecture, Math.random, new Set()) : undefined
    }
    if (own) set((state) => ({ seen: new Set(state.seen).add(own.courseQuestionId!) }))
    const question = own ?? makeQuestion(atlas, quizPool(), study.perturbations, Math.random, get().question ?? undefined)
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
