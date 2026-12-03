import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { type Group, MathUtils } from 'three'
import { structureIndex } from '../../data/structures'
import { useLabStore } from '../../labs/useLabStore'
import { anchorPosition } from '../screenAnchors'
import { boundsOf, ligandCentre, StructureModel } from '../structures/StructureModel'
import { useStructure } from '../structures/useStructure'

/** How much of the stage, in the stage's own units, a structure is scaled to fill. */
const FILL = 1.7

export const ligandAnchorKey = (ligandId: string) => `structure:ligand:${ligandId}`

/** One real structure from the Protein Data Bank, scaled to fill the lab's stage. */
export function StructureLab() {
  const structureId = useLabStore((state) => state.structureId)
  const representation = useLabStore((state) => state.representation)
  const entry = structureIndex.structures.find((candidate) => candidate.id === structureId) ?? structureIndex.structures[0]
  const data = useStructure(entry.id)
  const model = useRef<Group>(null)
  const bounds = useMemo(() => data && boundsOf(data), [data])
  // Where each labelled small molecule is, in the structure's own frame.
  const labelled = useMemo(
    () => (data ? entry.ligands.flatMap(({ id }) => [{ id, at: ligandCentre(data, id) }]).filter((item) => item.at !== undefined) : []),
    [data, entry],
  )

  useFrame(() => {
    if (!model.current) return
    for (const { id, at } of labelled) model.current.localToWorld(anchorPosition(ligandAnchorKey(id)).copy(at!))
  })

  if (!data || !bounds) return null
  return (
    <group position-y={-0.25} scale={FILL / bounds.radius} rotation={entry.view.map(MathUtils.degToRad) as [number, number, number]}>
      <group ref={model} position={bounds.centre.clone().negate()}>
        <StructureModel data={data} entry={entry} representation={representation} />
      </group>
    </group>
  )
}
