// Saturated, luminous colours on a deep indigo ground. Membrane systems that form the
// cell's architecture (plasma membrane, ER, nucleus) run from aqua through azure to
// violet; the organelles the atlas is mostly about (mitochondria, Golgi) are hot orange
// and amber; the small vesicular organelles each get their own accent.

/** Middle tone of the backdrop; distant objects fade toward it. */
export const BACKGROUND = '#0a0f2c'
/** Backdrop gradient, from overhead through the horizon to underfoot. */
export const BACKDROP = { top: '#16307a', middle: BACKGROUND, bottom: '#34104f' }

/** Display colour per organelle id (ids come from data/organelles.json). */
export const palette: Record<string, string> = {
  'plasma-membrane': '#5ef2e6',
  cytosol: '#6fd8f0',
  nucleus: '#6a5cff',
  nucleolus: '#b14dff',
  'rough-er': '#1ea7ff',
  'smooth-er': '#19e6b8',
  golgi: '#ffb81c',
  mitochondrion: '#ff5a36',
  lysosome: '#ff3d9a',
  peroxisome: '#8be04a',
  ribosome: '#ffe7b3',
  cytoskeleton: '#a9c1ff',
  centrosome: '#e6ecff',
  endosome: '#8f8bff',
  vesicle: '#ffd166',
  'lipid-droplet': '#ffe45c',
  glycogen: '#e8d3a0',
}

/** Colours of the layers shown when a mitochondrion is opened up. */
export const mitochondrionPalette = {
  outerMembrane: '#ff5a36',
  outerMembraneCut: '#c43a1c',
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
  'rrna-synthesis': '#9ad1ff',
  'cytoskeleton-dynamics': '#d0b3ff',
  'cell-cycle-control': '#ffb3c7',
  'dna-damage-response': '#ff8fa3',
  'chromatin-organisation': '#9db4ff',
  'mitotic-spindle': '#7dffb0',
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
