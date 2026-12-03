import { useEffect, useState } from 'react'
import { loadStructure, type StructureData } from '../../data/structures'

/** The coordinates of a structure, or undefined while they are being fetched. */
export function useStructure(id: string): StructureData | undefined {
  const [state, setState] = useState<{ id: string; data: StructureData } | undefined>()
  useEffect(() => {
    let current = true
    void loadStructure(id).then((data) => {
      if (current) setState({ id, data })
    })
    return () => {
      current = false
    }
  }, [id])
  return state?.id === id ? state.data : undefined
}
