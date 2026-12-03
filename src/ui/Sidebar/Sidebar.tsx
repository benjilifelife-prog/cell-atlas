import { isFiltering } from '../../lib/search'
import { useAtlasStore } from '../../state/useAtlasStore'
import { OrganelleCard } from '../OrganelleCard'
import { Filters } from './Filters'
import { PathwayBrowser } from './PathwayBrowser'
import { ResultList } from './ResultList'
import { SearchBox } from './SearchBox'

/**
 * The left-hand panel. The search box and filters are always on top; below them it shows
 * the matches while a search or filter is set, otherwise the focused organelle, otherwise
 * the list of pathways to browse.
 */
export function Sidebar() {
  const open = useAtlasStore((state) => state.sidebarOpen)
  const toggleSidebar = useAtlasStore((state) => state.toggleSidebar)
  const filtering = useAtlasStore((state) => isFiltering(state.filter))
  const focusedId = useAtlasStore((state) => state.focus?.organelleId)

  return (
    <aside className={open ? 'sidebar' : 'sidebar is-collapsed'}>
      <div className="sidebar-top">
        {open && <SearchBox />}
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
          <Filters />
          <div className="sidebar-body">
            {filtering ? <ResultList /> : focusedId ? <OrganelleCard organelleId={focusedId} /> : <PathwayBrowser />}
          </div>
        </>
      )}
    </aside>
  )
}
