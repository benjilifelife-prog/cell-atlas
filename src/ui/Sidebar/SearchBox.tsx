import { atlas } from '../../data/loader'
import { useAtlasStore } from '../../state/useAtlasStore'

export function SearchBox() {
  const query = useAtlasStore((state) => state.filter.query)
  const setFilter = useAtlasStore((state) => state.setFilter)

  return (
    <label className="search-box">
      <span aria-hidden="true">⌕</span>
      <input
        type="search"
        value={query}
        placeholder={`Search ${atlas.reactions.length} reactions`}
        aria-label="Search reactions by name, enzyme, gene or metabolite"
        onChange={(event) => setFilter({ query: event.target.value })}
        // Escape is the app's "step back" key; here it should only leave the box.
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          event.currentTarget.blur()
        }}
      />
    </label>
  )
}
