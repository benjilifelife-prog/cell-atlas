/** Display colour per organelle id (ids come from data/organelles.json). */
export const palette: Record<string, string> = {
  'plasma-membrane': '#8ec5e8',
  cytosol: '#a9d8ee',
  nucleus: '#5b57c9',
  nucleolus: '#7b2d8e',
  'rough-er': '#3f8fdc',
  'smooth-er': '#3fc5ae',
  golgi: '#f0b548',
  mitochondrion: '#e8694a',
  lysosome: '#d9558f',
  peroxisome: '#7fca55',
  ribosome: '#e6cf9a',
  cytoskeleton: '#c7d2e2',
}

/** Colours for structures that are drawn but are not organelles in their own right. */
export const detailPalette = {
  nucleoplasm: '#8f8be0',
  heterochromatin: '#3a3690',
  nuclearPore: '#2b2870',
  boundRibosome: '#1d4f8f',
  glycogen: '#f4ecd2',
  actin: '#e39a9a',
}
