// One cool family for the membrane systems that form the cell's architecture (plasma
// membrane, ER, nucleus), warm accents for the organelles the atlas is mostly about
// (mitochondria, Golgi), and distinct small accents for the vesicular organelles.

export const BACKGROUND = '#08131d'

/** Display colour per organelle id (ids come from data/organelles.json). */
export const palette: Record<string, string> = {
  'plasma-membrane': '#8fdcdc',
  cytosol: '#7ccbd6',
  nucleus: '#5459c8',
  nucleolus: '#5b2a94',
  'rough-er': '#2f9bd4',
  'smooth-er': '#35c9ae',
  golgi: '#f2b24a',
  mitochondrion: '#ee6f4e',
  lysosome: '#e0559a',
  peroxisome: '#9bd45a',
  ribosome: '#eadcbd',
  cytoskeleton: '#b9c7dd',
  centrosome: '#dfe6f2',
  endosome: '#9aa8ff',
  vesicle: '#f7cf7e',
  'lipid-droplet': '#f4e389',
  glycogen: '#d9c9a3',
}

/** Colours of the layers shown when a mitochondrion is opened up. */
export const mitochondrionPalette = {
  outerMembrane: '#ee6f4e',
  outerMembraneCut: '#b9472e',
  intermembraneSpace: '#ffd9c7',
  innerMembrane: '#f7b267',
  matrix: '#74292a',
  atpSynthase: '#fff0b8',
  granule: '#35100f',
  mtDna: '#8fd3ff',
}

const pathwayPalette: Record<string, string> = {
  glycolysis: '#ff8a5c',
  'pyruvate-oxidation': '#ffb347',
  'tca-cycle': '#ffd84d',
  'electron-transport': '#5fe3ff',
  'fatty-acid-oxidation': '#ff6b9d',
  gluconeogenesis: '#7ee081',
  'pentose-phosphate-pathway': '#c9f277',
  'urea-cycle': '#b79cff',
  'malate-aspartate-shuttle': '#ff9de2',
  'fatty-acid-synthesis': '#f4a261',
  'cholesterol-synthesis': '#e9c46a',
  'glycogen-metabolism': '#e6d5a8',
  'dna-replication': '#6fa8ff',
  transcription: '#8ce0c0',
  translation: '#f6e58d',
  'secretory-pathway': '#ffc078',
  'ubiquitin-proteasome': '#a5b4fc',
  'lysosomal-degradation': '#f783ac',
  'peroxisomal-oxidation': '#b2f2bb',
  'membrane-transport': '#74c0fc',
  'insulin-signalling': '#ffa8a8',
}

/** Colour used for a pathway's reaction markers and links. */
export function pathwayColor(pathwayId: string): string {
  return pathwayPalette[pathwayId] ?? '#ffffff'
}

/** Colours for structures that are drawn but are not organelles in their own right. */
export const detailPalette = {
  nucleoplasm: '#8f93e6',
  nuclearPore: '#2b2d78',
  actin: '#e59aa6',
}
