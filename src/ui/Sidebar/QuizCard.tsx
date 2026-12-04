import { useEffect } from 'react'
import { lectureById } from '../../data/course'
import { atlas } from '../../data/loader'
import { goToReaction } from '../../scene/navigation'
import { useAtlasStore } from '../../state/useAtlasStore'
import { quizPool, useQuizStore } from '../../state/useQuizStore'

/**
 * One question at a time. They are generated from the reactions matching the filters above,
 * or, when a lecture has been chosen in the Course tab, drawn from that lecture.
 */
export function QuizCard() {
  const { question, chosenId, right, asked, streak, next, answer, lectureId, setLecture } = useQuizStore()
  const lecture = lectureById.get(lectureId ?? '')
  // Re-read the pool when the filters change, so the count shown is current.
  useAtlasStore((state) => state.filter)
  const pool = quizPool()

  useEffect(() => {
    if (!question) next()
  }, [question, next])
  if (!question) return null

  const answered = chosenId !== null
  const correct = chosenId === question.answerId
  // A click in the cell can name an organelle that was not one of the four offered.
  const offTheList = answered && !question.options.some((option) => option.id === chosenId)

  return (
    <div className="quiz">
      <div className="quiz-score">
        <span>
          <strong>{right}</strong> of {asked} right
          {streak > 1 && ` · ${streak} in a row`}
        </span>
        <span>{lecture ? `Lecture ${lecture.number}` : pool.length === atlas.reactions.length ? `All ${pool.length} reactions` : `${pool.length} filtered reactions`}</span>
      </div>
      {lecture && (
        <button type="button" className="status-chip" title="Go back to questions from the whole atlas" onClick={() => setLecture(null)}>
          <strong>{lecture.name}</strong> only <span aria-hidden="true">×</span>
        </button>
      )}

      <h3>{question.prompt}</h3>
      <p className="quiz-subject">{question.subject}</p>
      {question.kind === 'location' && !answered && <p className="quiz-hint">Click the organelle in the cell, or choose:</p>}

      <div className="quiz-options">
        {question.options.map((option) => {
          const state = !answered ? '' : option.id === question.answerId ? 'is-right' : option.id === chosenId ? 'is-wrong' : 'is-idle'
          return (
            <button key={option.id} type="button" className={state} disabled={answered} onClick={() => answer(option.id)}>
              {option.label}
            </button>
          )
        })}
      </div>

      {answered && (
        <div className={correct ? 'quiz-result is-right' : 'quiz-result is-wrong'}>
          <strong>
            {correct ? 'Right.' : offTheList ? `Not the ${atlas.organelleById.get(chosenId)?.name.toLowerCase() ?? 'place you clicked'}.` : 'Not quite.'}
          </strong>
          <p>{question.explanation}</p>
          <nav className="study-steps">
            <button type="button" className="step-button" disabled={!question.reactionId} onClick={() => question.reactionId && goToReaction(question.reactionId)}>
              Show me
            </button>
            <button type="button" className="step-button is-primary" onClick={next}>
              Next question →
            </button>
          </nav>
        </div>
      )}
    </div>
  )
}
