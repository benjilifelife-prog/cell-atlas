import { type StudyMode, useStudyStore } from '../../state/useStudyStore'

const MODES: { id: StudyMode; label: string; title: string }[] = [
  { id: 'explore', label: 'Explore', title: 'Search and browse reactions' },
  { id: 'course', label: 'Course', title: 'Your lectures, with each objective tied to the place that shows it' },
  { id: 'journeys', label: 'Journeys', title: 'Follow one molecule through the cell' },
  { id: 'break', label: 'Break it', title: 'Apply a toxin, a drug or an inherited disease and see what fails' },
  { id: 'quiz', label: 'Quiz', title: 'Test yourself on what is in the atlas' },
  { id: 'ask', label: 'Ask', title: 'Ask a tutor that answers from the atlas' },
]

/** Switches what the sidebar is for. */
export function ModeTabs() {
  const mode = useStudyStore((state) => state.mode)
  const setMode = useStudyStore((state) => state.setMode)

  return (
    <div className="mode-tabs" role="tablist">
      {MODES.map(({ id, label, title }) => (
        <button key={id} type="button" role="tab" aria-selected={mode === id} className={mode === id ? 'is-on' : ''} title={title} onClick={() => setMode(id)}>
          {label}
        </button>
      ))}
    </div>
  )
}
