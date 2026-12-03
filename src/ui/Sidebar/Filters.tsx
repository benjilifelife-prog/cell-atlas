import { atlas } from '../../data/loader'
import { useAtlasStore } from '../../state/useAtlasStore'

// Only organelles that have at least one reaction are worth filtering by.
const organellesWithReactions = atlas.organelles.filter((organelle) =>
  atlas.reactions.some((reaction) => reaction.organelle === organelle.id),
)

interface FilterSelectProps {
  label: string
  everything: string
  value: string | null
  options: { id: string; name: string }[]
  onChange: (id: string | null) => void
}

function FilterSelect({ label, everything, value, options, onChange }: FilterSelectProps) {
  return (
    <label className={value ? 'filter is-set' : 'filter'}>
      <span>{label}</span>
      <select value={value ?? ''} onChange={(event) => onChange(event.target.value || null)}>
        <option value="">{everything}</option>
        {options.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}

/** Narrow the reactions shown to one pathway, one organelle, or both. */
export function Filters() {
  const filter = useAtlasStore((state) => state.filter)
  const setFilter = useAtlasStore((state) => state.setFilter)

  return (
    <div className="filters">
      <FilterSelect
        label="Pathway"
        everything="All pathways"
        value={filter.pathwayId}
        options={atlas.pathways}
        onChange={(pathwayId) => setFilter({ pathwayId })}
      />
      <FilterSelect
        label="Organelle"
        everything="All organelles"
        value={filter.organelleId}
        options={organellesWithReactions}
        onChange={(organelleId) => setFilter({ organelleId })}
      />
    </div>
  )
}
