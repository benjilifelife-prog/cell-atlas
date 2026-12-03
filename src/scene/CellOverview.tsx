import { useMemo } from 'react'
import { IcosahedronGeometry } from 'three'
import {
  endosomes,
  freeRibosomes,
  lipidDroplets,
  lysosomes,
  peroxisomes,
  transportVesicles,
} from './cellLayout'
import { FocusedInterior } from './interiors/FocusedInterior'
import { Centrosome } from './organelles/Centrosome'
import { Cytoskeleton } from './organelles/Cytoskeleton'
import { Cytosol } from './organelles/Cytosol'
import { GlycogenGranules } from './organelles/GlycogenGranules'
import { Golgi } from './organelles/Golgi'
import { InstancedOrganelles } from './organelles/InstancedOrganelles'
import { Mitochondria } from './organelles/Mitochondria'
import { Nucleolus } from './organelles/Nucleolus'
import { Nucleus } from './organelles/Nucleus'
import { ParticleSwarm } from './organelles/ParticleSwarm'
import { PlasmaMembrane } from './organelles/PlasmaMembrane'
import { RoughER } from './organelles/RoughER'
import { SmoothER } from './organelles/SmoothER'
import { palette } from './palette'
import { useCellEffect } from '../state/useStudyStore'
import { CompartmentLinks } from './reactions/CompartmentLinks'

export function CellOverview() {
  // Unit sphere shared by the round organelles; each body's scale sets its size.
  const sphere = useMemo(() => new IcosahedronGeometry(1, 2), [])
  // Where stored fat cannot be mobilised, the lipid droplets grow.
  const lipidOverload = useCellEffect('lipid-overload')
  const droplets = useMemo(
    () => (lipidOverload ? lipidDroplets.map((body) => ({ ...body, scale: body.scale.clone().multiplyScalar(1.5), radius: body.radius * 1.5 })) : lipidDroplets),
    [lipidOverload],
  )
  const rounds = { lysosome: lysosomes, peroxisome: peroxisomes, endosome: endosomes, 'lipid-droplet': droplets }

  return (
    <>
      <Nucleus />
      <Nucleolus />
      <RoughER />
      <SmoothER />
      <Golgi />
      <Mitochondria />
      {Object.entries(rounds).map(([id, bodies]) => (
        <InstancedOrganelles key={id} id={id} bodies={bodies} geometry={sphere} color={palette[id]} drift={0.12} />
      ))}
      <ParticleSwarm id="ribosome" points={freeRibosomes} radius={0.055} drift={0.035} />
      <ParticleSwarm id="vesicle" points={transportVesicles} radius={0.12} drift={0.09} />
      <GlycogenGranules />
      <Centrosome />
      <Cytoskeleton />
      <Cytosol />
      <PlasmaMembrane />
      <FocusedInterior />
      <CompartmentLinks />
    </>
  )
}
