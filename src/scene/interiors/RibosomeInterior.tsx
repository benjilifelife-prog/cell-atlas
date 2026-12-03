import { useMemo } from 'react'
import { CatmullRomCurve3, DoubleSide, TubeGeometry, Vector3 } from 'three'
import type { FocusTarget } from '../../state/useAtlasStore'
import { FlowingBeads } from '../FlowingBeads'
import { halfSphere, lumpyCutFace } from '../geometry/section'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { InteriorStage } from './InteriorStage'
import type { Slots } from './placeReactions'

const colors = {
  large: '#cdb47c',
  largeCut: '#f1e4c2',
  small: '#b08d4f',
  smallCut: '#e2cc98',
  tunnel: '#7d683c',
  mrna: '#5fe3ff',
  peptide: '#ffab96',
  // tRNAs in the A (arriving), P (holding the chain) and E (leaving) sites.
  trna: { a: '#7fca55', p: '#ee6f4e', e: '#9aa8c4' },
}

/** Uneven surface for a subunit; `seed` makes the two subunits differ. */
const lumpy = (seed: number) => (d: Vector3) =>
  1 + 0.07 * Math.sin(5 * d.x + seed) + 0.06 * Math.sin(6 * d.y + seed * 2) + 0.05 * Math.sin(7 * d.z + seed * 3)

interface SubunitShape {
  seed: number
  scale: [number, number, number]
  position: [number, number, number]
}

const LARGE: SubunitShape = { seed: 1.3, scale: [0.95, 0.66, 0.8], position: [0, 0.4, 0] }
// Set a hair forward so its cut face wins where the two subunits overlap.
const SMALL: SubunitShape = { seed: 4.1, scale: [0.85, 0.4, 0.7], position: [0, -0.52, 0.006] }

function Subunit({ shape, color, cutColor }: { shape: SubunitShape; color: string; cutColor: string }) {
  const surface = useMemo(() => halfSphere(1, lumpy(shape.seed)), [shape])
  const cut = useMemo(() => lumpyCutFace(1, lumpy(shape.seed)), [shape])
  return (
    <group position={shape.position} scale={shape.scale}>
      <mesh geometry={surface} receiveShadow>
        <OrganelleMaterial color={color} side={DoubleSide} />
      </mesh>
      <mesh geometry={cut}>
        <OrganelleMaterial color={cutColor} roughness={0.8} side={DoubleSide} />
      </mesh>
    </group>
  )
}

const PEPTIDYL_CENTRE = new Vector3(0.02, 0.36, 0.05)
const TUNNEL_EXIT = new Vector3(0.08, 1.04, 0.05)

// Route of the growing protein: up the exit tunnel from the peptidyl-transferase centre, then out.
const peptideRoute = new CatmullRomCurve3(
  Array.from({ length: 18 }, (_, i) => {
    const along = i / 11
    if (along <= 1) return PEPTIDYL_CENTRE.clone().lerp(TUNNEL_EXIT, along)
    const out = i - 11
    return new Vector3(TUNNEL_EXIT.x + 0.14 * Math.sin(out * 1.3), TUNNEL_EXIT.y + out * 0.065, 0.05)
  }),
)

const slots: Slots = {
  // Decoding centre (where codon meets anticodon), then elsewhere on the subunit.
  'small-subunit': [new Vector3(0.34, -0.42, 0.08), new Vector3(-0.55, -0.58, 0.08), new Vector3(0.62, -0.62, 0.08)],
  // Peptidyl-transferase centre, then the factor-binding site beside the A site.
  'large-subunit': [
    new Vector3(0.14, 0.46, 0.08),
    new Vector3(-0.55, 0.55, 0.08),
    new Vector3(0.66, 0.16, 0.08),
    new Vector3(0.52, 0.72, 0.08),
  ],
}

/**
 * A ribosome cut through the middle. The mRNA runs between the two subunits, three tRNAs
 * sit in the A, P and E sites, and the new protein leaves through a tunnel in the large subunit.
 */
export function RibosomeInterior({ focus }: { focus: FocusTarget }) {
  const mrna = useMemo(() => {
    const path = [-1.55, -0.8, 0, 0.8, 1.55].map((x) => new Vector3(x, -0.19 - 0.05 * x * x, 0.05))
    return new TubeGeometry(new CatmullRomCurve3(path), 40, 0.032, 8)
  }, [])

  return (
    <InteriorStage focus={focus} slots={slots} tilt={0.2}>
      <Subunit shape={LARGE} color={colors.large} cutColor={colors.largeCut} />
      <Subunit shape={SMALL} color={colors.small} cutColor={colors.smallCut} />
      {/* Exit tunnel, drawn on the cut face of the large subunit. */}
      <mesh position={[0.05, 0.7, 0.004]} rotation-z={-0.088}>
        <planeGeometry args={[0.1, 0.7]} />
        <OrganelleMaterial color={colors.tunnel} roughness={0.9} />
      </mesh>
      <mesh geometry={mrna}>
        <OrganelleMaterial color={colors.mrna} />
      </mesh>
      {(['e', 'p', 'a'] as const).map((site, i) => (
        <mesh key={site} position={[-0.3 + i * 0.3, 0.09, 0.07]} rotation-z={(i - 1) * -0.18}>
          <capsuleGeometry args={[0.055, 0.42, 4, 10]} />
          <OrganelleMaterial color={colors.trna[site]} />
        </mesh>
      ))}
      <FlowingBeads count={18} radius={0.036} color={colors.peptide} speed={0.05} pathAt={(t, target) => peptideRoute.getPoint(t, target)} />
    </InteriorStage>
  )
}
