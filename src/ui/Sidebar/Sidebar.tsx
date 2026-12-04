import { isFiltering } from '../../lib/search'
import { useAtlasStore } from '../../state/useAtlasStore'
import { useStudyStore } from '../../state/useStudyStore'
import { OrganelleCard } from '../OrganelleCard'
import { BreakBrowser } from './BreakBrowser'
import { CourseBrowser } from './CourseBrowser'
import { Filters } from './Filters'
import { JourneyBrowser } from './JourneyBrowser'
import { ModeTabs } from './ModeTabs'
import { PathwayBrowser } from './PathwayBrowser'
import { QuizCard } from './QuizCard'
import { ResultList } from './ResultList'
import { SearchBox } from './SearchBox'
import { TutorPanel } from './TutorPanel'

const HEADINGS = { course: 'Your course', journeys: 'Guided journeys', break: 'Break the cell', ask: 'Ask the cell' }

/**
 * The left-hand panel, with a tab for each way of using the atlas. Exploring shows the
 * matches while a search or filter is set, otherwise the focused organelle, otherwise the
 * list of pathways. The other tabs are guided journeys, breaking a step, and a quiz.
 */
export function Sidebar() {
  const open = useAtlasStore((state) => state.sidebarOpen)
  const toggleSidebar = useAtlasStore((state) => state.toggleSidebar)
  const filtering = useAtlasStore((state) => isFiltering(state.filter))
  const focusedId = useAtlasStore((state) => state.focus?.organelleId)
  const mode = useStudyStore((state) => state.mode)
  // Search and filters narrow what is explored and what the quiz asks about.
  const searchable = mode === 'explore' || mode === 'quiz'

  return (
    <aside className={open ? 'sidebar' : 'sidebar is-collapsed'}>
      <div className="sidebar-top">
        {open && (searchable ? <SearchBox /> : <span className="sidebar-heading">{HEADINGS[mode]}</span>)}
        <button
          type="button"
          className="icon-button"
          aria-label={open ? 'Hide sidebar' : 'Show sidebar'}
          title={open ? 'Hide sidebar' : 'Search and browse'}
          onClick={toggleSidebar}
        >
          {open ? '‹' : '⌕'}
        </button>
      </div>
      {open && (
        <>
          <ModeTabs />
          {searchable && <Filters />}
          <div className={mode === 'ask' ? 'sidebar-body is-chat' : 'sidebar-body'}>
            {mode === 'course' && <CourseBrowser />}
            {mode === 'journeys' && <JourneyBrowser />}
            {mode === 'break' && <BreakBrowser />}
            {mode === 'quiz' && <QuizCard />}
            {mode === 'ask' && <TutorPanel />}
            {mode === 'explore' &&
              (filtering ? <ResultList /> : focusedId ? <OrganelleCard organelleId={focusedId} /> : <PathwayBrowser />)}
          </div>
        </>
      )}
    </aside>
  )
}
