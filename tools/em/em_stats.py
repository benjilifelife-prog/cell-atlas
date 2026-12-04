import sys, numpy as np
tools, cache, work = sys.argv[1:4]
sys.path.insert(0, tools)
import n5
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
D, V = 'jrc_mus-liver', 0.128
d = np.load(f'{work}/cell.npz'); cell, lo = d['cell'], d['lo']
# Remove thin tails: keep what survives an opening, grown back within the original mask.
core = ndi.binary_opening(cell, structure=ndi.generate_binary_structure(3, 1), iterations=4)
lab, n = ndi.label(core); core = lab == (1 + int(np.argmax(ndi.sum(core, lab, range(1, n + 1)))))
cell = ndi.binary_dilation(core, iterations=5) & cell
pts = np.argwhere(cell); b0 = np.maximum(pts.min(0) - 12, 0); b1 = np.minimum(pts.max(0) + 13, cell.shape)
print('refined volume', round(cell.sum() * V**3), 'µm³; bbox µm', np.round((b1 - b0) * V, 1), 'touches edge', bool(cell[0].any() or cell[-1].any()))
sl = tuple(slice(a, b) for a, b in zip(b0, b1))
cellc = cell[sl]
mito, _ = n5.read(cache, D, 'labels/mito_seg/s3', lo=lo + b0, hi=lo + b1)
er, _ = n5.read(cache, D, 'labels/er_seg/s5', lo=lo + b0, hi=lo + b1)
shape = tuple(min(v.shape[i] for v in (cellc, mito, er)) for i in range(3))
cellc, mito, er = (v[:shape[0], :shape[1], :shape[2]] for v in (cellc, mito, er))
nuc = d['nuc'][sl][:shape[0], :shape[1], :shape[2]]
inside = mito[cellc]
ids, counts = np.unique(inside[inside > 0], return_counts=True)
total = dict(zip(*np.unique(mito[mito > 0], return_counts=True)))
mine = [i for i, c in zip(ids, counts) if c > 0.5 * total[i]]
vols = np.array([total[i] for i in mine]) * V**3
print(f'mitochondria mostly inside: {len(mine)}; volume {vols.sum():.0f} µm³ = {vols.sum() / (cellc.sum() * V**3):.1%} of the cell; median {np.median(vols):.2f} µm³, largest {vols.max():.1f} µm³')
print(f'ER voxels in cell: {(er[cellc] > 0).mean():.1%} of cell volume at 128 nm')
print(f'nuclei: {[(int(i), round(float((nuc == i).sum() * V**3))) for i in d["nuclei"]]}')
for name, vol, sigma, step in [('cell', cellc, 1.5, 2), ('cell', cellc, 1.5, 3), ('mito', np.isin(mito, mine), 0.7, 1), ('mito', np.isin(mito, mine), 1.0, 2), ('er', (er > 0) & cellc, 1.0, 2), ('er', (er > 0) & cellc, 2.0, 2), ('nuc', np.isin(nuc, d['nuclei']), 1.0, 2)]:
    f = ndi.gaussian_filter(vol.astype(np.float32), sigma)
    v, t, _, _ = marching_cubes(f, level=0.5, step_size=step, spacing=(V, V, V))
    print(f'  {name:5s} sigma {sigma} step {step}: {len(v):8d} verts {len(t):8d} tris')
np.savez_compressed(f'{work}/cell_box.npz', cell=cellc, mito=mito, er=er, nuc=nuc, mine=np.array(mine), origin=lo + b0, nuclei=d['nuclei'], ecs=d['ecs'][sl][:shape[0], :shape[1], :shape[2]], pm=d['pm'][sl][:shape[0], :shape[1], :shape[2]])
