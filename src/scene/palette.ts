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

/** Colours for structures that are drawn but are not organelles in their own right. */
export const detailPalette = {
  nucleoplasm: '#8f93e6',
  nuclearPore: '#2b2d78',
  actin: '#e59aa6',
}
