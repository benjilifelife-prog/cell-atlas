import { useLayoutEffect, useMemo, useRef } from 'react'
import { type BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, type InstancedMesh, Matrix4, TubeGeometry, Vector3 } from 'three'
import { NM, type StructureData, type StructureEntry } from '../../data/structures'
import { mergeParts } from '../geometry/parametric'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { setSegment } from '../views/segments'

export type Representation = 'atoms' | 'backbone'

// Sizes in nanometres. Atoms are drawn at about their van der Waals size, so that
// together they show the surface of the protein.
const ATOM_RADIUS = 0.17
const BACKBONE_RADIUS = 0.11
const LIGAND_ATOM_RADIUS = 0.075
const BOND_RADIUS = 0.035
// Above this many atoms each sphere is drawn with fewer triangles.
const MANY_ATOMS = 16000

// Atoms take their chain's colour, shifted slightly by element so the surface has texture.
const ELEMENT_TINT: Record<string, Color> = { N: new Color('#3b5bdb'), O: new Color('#e03131'), S: new Color('#f2c94c') }
const LIGAND_COLORS: Record<string, string> = { C: '#e6e9ef', N: '#4d7cff', O: '#ff4d5e', P: '#ff9f1c', S: '#f2c94c', Mg: '#7dff8a', F: '#9ff5ff' }

interface StructureModelProps {
  data: StructureData
  entry: StructureEntry
  representation: Representation
  /** Draw only these chains (and the ligands they hold). Default: all. */
  chains?: string[]
  /** Radius of the backbone tube in nanometres. Thinner shows more of what lies behind it. */
  backboneRadius?: number
}

const pointAt = (xyz: number[], i: number, target = new Vector3()) => target.set(xyz[i * 3] * NM, xyz[i * 3 + 1] * NM, xyz[i * 3 + 2] * NM)

/** A smooth tube through a chain's alpha carbons, broken wherever the model is. */
function backboneOf(chain: StructureData['chains'][number], radius: number): BufferGeometry | undefined {
  const count = chain.trace.length / 3
  const cuts = [0, ...chain.breaks, count]
  const parts: BufferGeometry[] = []
  for (let s = 0; s + 1 < cuts.length; s++) {
    const points = Array.from({ length: cuts[s + 1] - cuts[s] }, (_, i) => pointAt(chain.trace, cuts[s] + i))
    if (points.length < 2) continue
    parts.push(new TubeGeometry(new CatmullRomCurve3(points), points.length * 3, radius, 6))
  }
  return parts.length > 0 ? mergeParts(parts) : undefined
}

/** Every atom of the chosen chains as a sphere, in one draw call. */
function Atoms({ chains, colors }: { chains: StructureData['chains']; colors: Map<string, string> }) {
  const mesh = useRef<InstancedMesh>(null)
  const total = chains.reduce((sum, chain) => sum + chain.elements.length, 0)

  useLayoutEffect(() => {
    if (!mesh.current) return
    const matrix = new Matrix4()
    const position = new Vector3()
    const color = new Color()
    let n = 0
    for (const chain of chains) {
      const base = new Color(colors.get(chain.id) ?? '#cccccc')
      for (let i = 0; i < chain.elements.length; i++) {
        mesh.current.setMatrixAt(n, matrix.makeTranslation(pointAt(chain.xyz, i, position)))
        const tint = ELEMENT_TINT[chain.elements[i]]
        mesh.current.setColorAt(n, tint ? color.copy(base).lerp(tint, 0.16) : base)
        n++
      }
    }
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [chains, colors])

  return (
    // Keyed by size, so the mesh is rebuilt when a different set of chains is shown.
    <instancedMesh key={total} ref={mesh} args={[undefined, undefined, total]}>
      <icosahedronGeometry args={[ATOM_RADIUS, total > MANY_ATOMS ? 0 : 1]} />
      <OrganelleMaterial color="#ffffff" roughness={0.65} />
    </instancedMesh>
  )
}

/** The small molecules bound to the protein, as balls and sticks coloured by element. */
function Ligands({ ligands }: { ligands: StructureData['ligands'] }) {
  const atoms = useRef<InstancedMesh>(null)
  const bonds = useRef<InstancedMesh>(null)
  const stick = useMemo(() => new CylinderGeometry(BOND_RADIUS, BOND_RADIUS, 1, 6).translate(0, 0.5, 0), [])
  const atomCount = ligands.reduce((sum, ligand) => sum + ligand.elements.length, 0)
  const bondCount = ligands.reduce((sum, ligand) => sum + ligand.bonds.length, 0)

  useLayoutEffect(() => {
    if (!atoms.current || !bonds.current) return
    const matrix = new Matrix4()
    const color = new Color()
    const a = new Vector3()
    const b = new Vector3()
    let atom = 0
    let bond = 0
    for (const ligand of ligands) {
      ligand.elements.forEach((element, i) => {
        // Metal ions are drawn a little larger than the atoms of the molecule they sit beside.
        const size = element === 'Mg' || element === 'Zn' ? 1.5 : 1
        atoms.current!.setMatrixAt(atom, matrix.makeScale(size, size, size).setPosition(pointAt(ligand.xyz, i, a)))
        atoms.current!.setColorAt(atom, color.set(LIGAND_COLORS[element] ?? '#ffffff'))
        atom++
      })
      for (const [i, j] of ligand.bonds) setSegment(bonds.current, bond++, pointAt(ligand.xyz, i, a), pointAt(ligand.xyz, j, b))
    }
    atoms.current.instanceMatrix.needsUpdate = true
    if (atoms.current.instanceColor) atoms.current.instanceColor.needsUpdate = true
    bonds.current.instanceMatrix.needsUpdate = true
  }, [ligands])

  if (atomCount === 0) return null
  return (
    <group key={atomCount}>
      <instancedMesh ref={atoms} args={[undefined, undefined, atomCount]} frustumCulled={false}>
        <icosahedronGeometry args={[LIGAND_ATOM_RADIUS, 2]} />
        <OrganelleMaterial color="#ffffff" roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={bonds} args={[undefined, undefined, Math.max(bondCount, 1)]} geometry={stick} frustumCulled={false}>
        <OrganelleMaterial color="#d8dde8" />
      </instancedMesh>
    </group>
  )
}

/**
 * An experimentally determined structure, drawn in nanometres in the frame its file is
 * stored in. "Atoms" shows every atom as a sphere, which gives the protein's surface;
 * "backbone" shows only the path of each chain, so that what is bound inside can be seen.
 */
export function StructureModel({ data, entry, representation, chains: only, backboneRadius = BACKBONE_RADIUS }: StructureModelProps) {
  const chains = useMemo(() => (only ? data.chains.filter((chain) => only.includes(chain.id)) : data.chains), [data, only])
  const ligands = useMemo(() => (only ? data.ligands.filter((ligand) => only.includes(ligand.chain)) : data.ligands), [data, only])
  const colors = useMemo(() => new Map(entry.chains.flatMap((group) => group.ids.map((id) => [id, group.color] as const))), [entry])
  // One merged tube per colour.
  const backbones = useMemo(() => {
    if (representation !== 'backbone') return []
    const byColor = Map.groupBy(chains, (chain) => colors.get(chain.id) ?? '#cccccc')
    return [...byColor].flatMap(([color, group]) => {
      const parts = group.map((chain) => backboneOf(chain, backboneRadius)).filter((part) => part !== undefined)
      return parts.length > 0 ? [{ color, geometry: mergeParts(parts) }] : []
    })
  }, [chains, colors, representation, backboneRadius])

  return (
    <>
      {representation === 'atoms' && <Atoms chains={chains} colors={colors} />}
      {backbones.map(({ color, geometry }) => (
        <mesh key={color} geometry={geometry}>
          <OrganelleMaterial color={color} roughness={0.4} />
        </mesh>
      ))}
      <Ligands ligands={ligands} />
    </>
  )
}

/** Centre and radius, in nanometres, of the sphere that holds the chosen chains. */
export function boundsOf(data: StructureData, only?: string[]): { centre: Vector3; radius: number } {
  const chains = only ? data.chains.filter((chain) => only.includes(chain.id)) : data.chains
  const centre = new Vector3()
  let count = 0
  const point = new Vector3()
  for (const chain of chains) {
    for (let i = 0; i < chain.trace.length / 3; i++) {
      centre.add(pointAt(chain.trace, i, point))
      count++
    }
  }
  centre.divideScalar(Math.max(count, 1))
  let radius = 0
  for (const chain of chains) {
    for (let i = 0; i < chain.trace.length / 3; i++) radius = Math.max(radius, pointAt(chain.trace, i, point).distanceTo(centre))
  }
  return { centre, radius: radius + 0.4 }
}

/** Centre, in nanometres, of the first ligand with this component id. */
export function ligandCentre(data: StructureData, id: string, chain?: string): Vector3 | undefined {
  const ligand = data.ligands.find((candidate) => candidate.id === id && (!chain || candidate.chain === chain))
  if (!ligand) return undefined
  const centre = new Vector3()
  const point = new Vector3()
  const count = ligand.xyz.length / 3
  for (let i = 0; i < count; i++) centre.add(pointAt(ligand.xyz, i, point))
  return centre.divideScalar(count)
}
