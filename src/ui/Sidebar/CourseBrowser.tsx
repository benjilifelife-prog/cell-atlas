import { useState } from 'react'
import { course, type CourseLink, lectureById, linkName } from '../../data/course'
import { study } from '../../data/study'
import type { ViewId } from '../../data/views'
import { useLabStore } from '../../labs/useLabStore'
import { goToOrganelle, goToReaction, visitStop } from '../../scene/navigation'
import { useAtlasStore } from '../../state/useAtlasStore'
import { useQuizStore } from '../../state/useQuizStore'
import { useStudyStore } from '../../state/useStudyStore'
import { useViewStore } from '../../state/useViewStore'

const KIND_LABEL: Record<CourseLink['kind'], string> = {
  reaction: 'Reaction',
  perturbation: 'Break it',
  journey: 'Journey',
  organelle: 'Organelle',
  view: 'View',
  structure: 'Structure',
}

/** Takes the reader to wherever in the atlas an objective can be seen. */
function follow(link: CourseLink) {
  const { setMode, setPerturbation, setJourney } = useStudyStore.getState()
  switch (link.kind) {
    case 'reaction':
      return goToReaction(link.id)
    case 'organelle':
      return goToOrganelle(link.id)
    case 'view':
      return useViewStore.getState().setView(link.id as ViewId)
    case 'perturbation':
      setPerturbation(link.id)
      setMode('break')
      return useAtlasStore.getState().clearFocus()
    case 'journey':
      setJourney({ id: link.id, index: 0 })
      setMode('journeys')
      return visitStop(study.journeyById.get(link.id)!.stops[0])
    case 'structure':
      useLabStore.getState().set({ scene: 'structures', structureId: link.id })
      return goToOrganelle('cytoskeleton')
  }
}

/** One lecture: its learning objectives, each with a short answer and the places to see it. */
function LectureCard({ lectureId, onBack }: { lectureId: string; onBack: () => void }) {
  const lecture = lectureById.get(lectureId)!
  const [open, setOpen] = useState<string | null>(lecture.objectives[0].id)
  const quizOn = () => {
    useQuizStore.getState().setLecture(lecture.id)
    useStudyStore.getState().setMode('quiz')
  }

  return (
    <div className="study-card">
      <button type="button" className="back-link" onClick={onBack}>
        ← All lectures
      </button>
      <p className="study-kind">Lecture {lecture.number}</p>
      <h2>{lecture.name}</h2>
      <p>{lecture.summary}</p>
      <button type="button" className="step-button is-primary" onClick={quizOn}>
        Quiz me on this lecture ({lecture.questions.length} questions)
      </button>
      <h3>You should be able to</h3>
      <ol className="stop-list">
        {lecture.objectives.map((objective, i) => {
          const expanded = open === objective.id
          return (
            <li key={objective.id} className={expanded ? 'is-current' : ''}>
              <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : objective.id)}>
                <span className="stop-number">{i + 1}</span>
                <span className="stop-body">
                  <span className="stop-place">{objective.text}</span>
                  {expanded && <span className="stop-text">{objective.answer}</span>}
                </span>
              </button>
              {expanded && (
                <div className="course-links">
                  {objective.see.map((link) => (
                    <button key={`${link.kind}:${link.id}`} type="button" className="cite" title={`${KIND_LABEL[link.kind]}: go there`} onClick={() => follow(link)}>
                      {linkName(link)}
                    </button>
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ol>
      <p className="sources">
        <span className={lecture.verified ? 'verification is-verified' : 'verification'}>{lecture.verified ? 'Verified' : 'Not yet verified against the lecture'}</span>
      </p>
    </div>
  )
}

/** The course, lecture by lecture, with each objective tied to the place in the atlas that shows it. */
export function CourseBrowser() {
  const [lectureId, setLectureId] = useState<string | null>(course.lectures.length === 1 ? course.lectures[0].id : null)
  if (lectureId) return <LectureCard lectureId={lectureId} onBack={() => setLectureId(null)} />

  return (
    <div className="study-list">
      <h3>{course.course}</h3>
      {course.lectures.map((lecture) => (
        <button key={lecture.id} type="button" className="study-row" onClick={() => setLectureId(lecture.id)}>
          <strong>
            {lecture.number}. {lecture.name}
          </strong>
          <span>
            {lecture.objectives.length} objectives · {lecture.questions.length} questions
          </span>
        </button>
      ))}
      <p className="lab-note">{course.note}</p>
    </div>
  )
}
