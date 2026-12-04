import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BufferAttribute, BufferGeometry, Color, DoubleSide, type Mesh, type MeshBasicMaterial, Plane, SRGBColorSpace, type Texture, TextureLoader, Vector3 } from 'three'
import { create } from 'zustand'
import { emCell, type EmLayerId, emManifest, type EmMeshPart, loadEmMeshes, sliceUrl } from '../../data/em'
import { OrganelleMaterial } from '../organelles/OrganelleMaterial'
import { anchorPosition } from '../screenAnchors'

/** Scene units per micrometre: the cell, about 40 µm long, fills the view as the drawn cell does. */
const SCALE = 0.42
const { planes, extent } = emManifest.slices

interface EmControls {
  layers: Record<EmLayerId, boolean>
  /** Which micrograph is shown, as an index into the slices from lowest to highest; null hides it. */
  slice: number | null
  /** Cut the surfaces away above the micrograph, so that it can be seen from above. */
  cut: boolean
  toggleLayer: (id: EmLayerId) => void
  set: (change: Partial<Pick<EmControls, 'slice' | 'cut'>>) => void
}

export const useEmStore = create<EmControls>((set) => ({
  layers: Object.fromEntries(emCell.layers.map((layer) => [layer.id, layer.default])) as Record<EmLayerId, boolean>,
  slice: Math.floor(planes.length / 2),
  cut: true,
  toggleLayer: (id) => set((state) => ({ layers: { ...state.layers, [id]: !state.layers[id] } })),
  set: (change) => set(change),
}))

// Label points, in scene units. They never move.
const toScene = (point: [number, number, number]) => new Vector3(...point).multiplyScalar(SCALE)
anchorPosition('em:nucleus').copy(toScene(emManifest.nucleusCentres[0]))
anchorPosition('em:secondNucleus').copy(toScene(emManifest.nucleusCentres[1] ?? emManifest.nucleusCentres[0]))
anchorPosition('em:sinusoid').copy(toScene(emManifest.sinusoidPoint))

/** One part of a surface, straight from the binary file: nothing is copied or converted. */
function geometryOf(buffer: ArrayBuffer, part: EmMeshPart, tint?: Color): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Int16Array(buffer, part.positions, part.vertices * 3), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Int8Array(buffer, part.normals, part.vertices * 3), 3, true))
  geometry.setIndex(new BufferAttribute(new Uint16Array(buffer, part.indices, part.triangles * 3), 1))
  if (part.shades !== undefined && tint) {
    // Each mitochondrion has its own shade number; spread them around the layer's colour.
    const shades = new Uint8Array(buffer, part.shades, part.vertices)
    const colors = new Uint8Array(part.vertices * 3)
    const hsl = { h: 0, s: 0, l: 0 }
    tint.getHSL(hsl)
    const color = new Color()
    for (let i = 0; i < part.vertices; i++) {
      const t = shades[i] / 250
      color.setHSL(hsl.h + (t - 0.5) * 0.09, hsl.s, hsl.l * (0.75 + 0.5 * ((shades[i] * 7) % 11) / 10))
      colors[i * 3] = color.r * 255
      colors[i * 3 + 1] = color.g * 255
      colors[i * 3 + 2] = color.b * 255
    }
    geometry.setAttribute('color', new BufferAttribute(colors, 3, true))
  }
  geometry.computeBoundingSphere()
  return geometry
}

interface LayerProps {
  id: EmLayerId
  buffer: ArrayBuffer
  clip: Plane[] | undefined
}

/** One kind of structure: every part of its surface, in its colour. */
function Layer({ id, buffer, clip }: LayerProps) {
  const layer = emCell.layers.find((candidate) => candidate.id === id)!
  const shaded = id === 'mitochondria'
  const geometries = useMemo(
    () => emManifest.meshes[id]!.parts.map((part) => geometryOf(buffer, part, shaded ? new Color(layer.color) : undefined)),
    [buffer, id, layer.color, shaded],
  )
  useEffect(() => () => geometries.forEach((geometry) => geometry.dispose()), [geometries])
  // The cell's own surface and the sinusoid wall are drawn as glassy films so that what is inside shows.
  const film = id === 'cell' || id === 'sinusoid'

  return (
    <>
      {geometries.map((geometry, i) => (
        <mesh key={i} geometry={geometry} renderOrder={film ? 10 : 0}>
          {film ? (
            <OrganelleMaterial color={layer.color} opacity={id === 'cell' ? 0.45 : 0.3} roughness={0.3} side={DoubleSide} film clippingPlanes={clip} />
          ) : (
            <OrganelleMaterial color={shaded ? '#ffffff' : layer.color} vertexColors={shaded} side={DoubleSide} clippingPlanes={clip} />
          )}
        </mesh>
      ))}
    </>
  )
}

const loader = new TextureLoader()
const textures = new Map<string, Texture>()

/** The electron micrograph for the chosen slice, lying flat at its height in the cell. */
function Micrograph({ index }: { index: number }) {
  const mesh = useRef<Mesh>(null)
  const plane = planes[index]

  useEffect(() => {
    let current = true
    const show = (texture: Texture) => {
      if (!current || !mesh.current) return
      const material = mesh.current.material as MeshBasicMaterial
      material.map = texture
      material.needsUpdate = true
      mesh.current.visible = true
    }
    const cached = textures.get(plane.file)
    if (cached) show(cached)
    else {
      loader.load(sliceUrl(plane.file), (texture) => {
        texture.colorSpace = SRGBColorSpace
        textures.set(plane.file, texture)
        show(texture)
      })
    }
    return () => {
      current = false
    }
  }, [plane.file])

  const width = extent.x[1] - extent.x[0]
  const depth = extent.z[1] - extent.z[0]
  return (
    <mesh
      ref={mesh}
      visible={false}
      rotation-x={-Math.PI / 2}
      position={[((extent.x[0] + extent.x[1]) / 2) * SCALE, plane.height * SCALE, ((extent.z[0] + extent.z[1]) / 2) * SCALE]}
    >
      <planeGeometry args={[width * SCALE, depth * SCALE]} />
      <meshBasicMaterial side={DoubleSide} toneMapped={false} fog={false} />
    </mesh>
  )
}

/**
 * A real hepatocyte: surfaces built from a published electron microscopy volume of mouse
 * liver, with the micrographs they were built from. A slice can be moved through the
 * cell, cutting the surfaces away above it.
 */
export function EmCellScene() {
  const gl = useThree((state) => state.gl)
  const [buffer, setBuffer] = useState<ArrayBuffer>()
  const { layers, slice, cut } = useEmStore()
  // Keeps whatever lies below the plane; its height follows the chosen slice.
  const clipPlane = useMemo(() => new Plane(new Vector3(0, -1, 0), 0), [])
  const clip = useMemo(() => [clipPlane], [clipPlane])
  const cutting = slice !== null && cut

  useEffect(() => {
    let current = true
    void loadEmMeshes().then((data) => {
      if (current) setBuffer(data)
    })
    return () => {
      current = false
    }
  }, [])

  // Clipping by a material's own planes has to be switched on for the renderer.
  useEffect(() => {
    gl.localClippingEnabled = true
    return () => {
      gl.localClippingEnabled = false
    }
  }, [gl])

  useFrame(() => {
    // A hair above the micrograph, so the picture itself is never cut.
    if (slice !== null) clipPlane.constant = planes[slice].height * SCALE - 0.01
  })

  return (
    <>
      {buffer && (
        // Stored positions are whole numbers of `unitMicrometres`.
        <group scale={emManifest.unitMicrometres * SCALE}>
          {emCell.layers.map((layer) => layers[layer.id] && <Layer key={layer.id} id={layer.id} buffer={buffer} clip={cutting ? clip : undefined} />)}
        </group>
      )}
      {slice !== null && <Micrograph index={slice} />}
    </>
  )
}
