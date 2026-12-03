import { useMemo } from 'react'
import { IcosahedronGeometry } from 'three'
import {
  endosomes,
  freeRibosomes,
  glycogenGranules,
  lipidDroplets,
  lysosomes,
  peroxisomes,
  transportVesicles,
} from './cellLayout'
import { FocusedInterior } from './interiors/FocusedInterior'
import { Centrosome } from './organelles/Centrosome'
import { Cytoskeleton } from './organelles/Cytoskeleton'
import { Cytosol } from './organelles/Cytosol'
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
import { CompartmentLinks } from './reactions/CompartmentLinks'

export function CellOverview() {
  // Unit sphere shared by the round organelles; each body's scale sets its size.
  const sphere = useMemo(() => new IcosahedronGeometry(1, 2), [])
  const rounds = { lysosome: lysosomes, peroxisome: peroxisomes, endosome: endosomes, 'lipid-droplet': lipidDroplets }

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
      <ParticleSwarm id="glycogen" points={glycogenGranules} radius={0.065} drift={0.02} />
      <Centrosome />
      <Cytoskeleton />
      <Cytosol />
      <PlasmaMembrane />
      <FocusedInterior />
      <CompartmentLinks />
    </>
  )
}
