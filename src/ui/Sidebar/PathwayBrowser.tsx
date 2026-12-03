import type { CSSProperties } from 'react'
import { atlas } from '../../data/loader'
import { pathwayColor } from '../../scene/palette'
import { useAtlasStore } from '../../state/useAtlasStore'

/** Every pathway in the atlas. Choosing one filters to it and draws its route through the cell. */
export function PathwayBrowser() {
  const setFilter = useAtlasStore((state) => state.setFilter)

  return (
    <div className="pathway-browser">
      <h3>Pathways</h3>
      {atlas.pathways.map((pathway) => (
        <button
          key={pathway.id}
          type="button"
          className="pathway-row"
          style={{ '--pathway': pathwayColor(pathway.id) } as CSSProperties}
          onClick={() => setFilter({ pathwayId: pathway.id })}
        >
          <span className="pathway-swatch" />
          <span className="pathway-row-name">{pathway.name}</span>
          <span className="pathway-row-count">{pathway.steps.length}</span>
        </button>
      ))}
    </div>
  )
}
