import { Cytoskeleton } from './organelles/Cytoskeleton'
import { Cytosol } from './organelles/Cytosol'
import { Golgi } from './organelles/Golgi'
import { Lysosomes } from './organelles/Lysosomes'
import { Mitochondria } from './organelles/Mitochondria'
import { Nucleolus } from './organelles/Nucleolus'
import { Nucleus } from './organelles/Nucleus'
import { Peroxisomes } from './organelles/Peroxisomes'
import { PlasmaMembrane } from './organelles/PlasmaMembrane'
import { Ribosomes } from './organelles/Ribosomes'
import { RoughER } from './organelles/RoughER'
import { SmoothER } from './organelles/SmoothER'

export function CellOverview() {
  return (
    <>
      <Nucleus />
      <Nucleolus />
      <RoughER />
      <SmoothER />
      <Golgi />
      <Mitochondria />
      <Lysosomes />
      <Peroxisomes />
      <Ribosomes />
      <Cytoskeleton />
      <Cytosol />
      <PlasmaMembrane />
    </>
  )
}
