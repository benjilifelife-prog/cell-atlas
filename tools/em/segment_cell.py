"""Find one whole hepatocyte in the tissue block and save its mask.

usage: python -I segment_cell.py <tools> <cache> <work dir>
Works at 128 nm voxels in a 48 µm box. Cells are separated by a watershed seeded from the
nuclei and from the extracellular space, flooding the distance from the plasma membrane.
"""
import sys, numpy as np
tools, cache, work = sys.argv[1:4]
sys.path.insert(0, tools)
import n5
from scipy import ndimage as ndi
from skimage.segmentation import watershed
from skimage import io

D = 'jrc_mus-liver'
VOXEL = 0.128                                  # µm
CENTRE = np.array([26.0, 60.0, 43.0])          # µm, near the nucleus chosen from the overview slices
HALF = 24.0
lo = np.round((CENTRE - HALF) / VOXEL).astype(int)
hi = np.round((CENTRE + HALF) / VOXEL).astype(int)
print('box (µm):', lo * VOXEL, hi * VOXEL, 'voxels', hi - lo)

def crop(array, scale_nm):
    """A label volume resampled onto the 128 nm grid of the box."""
    f = VOXEL * 1000 / scale_nm                # how many source voxels per 128 nm voxel
    data, _ = n5.read(cache, D, array, lo=lo * f, hi=hi * f)
    if f == 1: return data
    f = int(f)
    s = [n // f * f for n in data.shape]
    blocks = data[:s[0], :s[1], :s[2]].reshape(s[0] // f, f, s[1] // f, f, s[2] // f, f)
    return blocks.max(axis=(1, 3, 5))          # a voxel is labelled if any finer voxel in it is

pm = crop('labels/pm_seg/s5', 128) > 0
nuc = crop('labels/nucleus_seg/s3', 128)
ecs = crop('labels/ecs_seg/s4', 64) > 0
shape = tuple(min(v.shape[i] for v in (pm, nuc, ecs)) for i in range(3))
pm, nuc, ecs = (v[:shape[0], :shape[1], :shape[2]] for v in (pm, nuc, ecs))
print('shape', shape, 'pm', round(pm.mean(), 4), 'ecs', round(ecs.mean(), 4), 'nuclei', len(np.unique(nuc)) - 1)

barrier = pm | ecs
distance = ndi.distance_transform_edt(~barrier)
markers = np.zeros(shape, dtype=np.int32)
ids = [i for i in np.unique(nuc) if i > 0]
for n, i in enumerate(ids, start=2):
    markers[ndi.binary_erosion(nuc == i, iterations=3)] = n
markers[ndi.binary_erosion(ecs, iterations=2)] = 1           # one basin for everything outside cells
basins = watershed(-distance, markers)
print('basins', len(np.unique(basins)))

# Two nuclei in one cell get a basin each. Where the wall between two basins is mostly not
# membrane, it is not a cell boundary: merge them.
def interface(a, b):
    touching = ndi.binary_dilation(basins == a, iterations=1) & (basins == b)
    near_membrane = ndi.binary_dilation(pm, iterations=2)
    return int(touching.sum()), float((touching & near_membrane).sum() / max(touching.sum(), 1))

target_id = int(nuc[tuple(np.round((np.array([28.7, 62.1, 46.1]) - lo * VOXEL) / VOXEL).astype(int))])
target = ids.index(target_id) + 2
print('target nucleus id', target_id, 'basin', target)
cell = basins == target
merged = [target]
for other in np.unique(basins[ndi.binary_dilation(cell, iterations=1)]):
    if other in (0, 1, target): continue
    area, covered = interface(target, other)
    print(f'  neighbour basin {other} (nucleus {ids[other - 2]}): shared wall {area * VOXEL**2:.0f} µm², {covered:.0%} of it on membrane')
    if area * VOXEL**2 > 20 and covered < 0.35:
        cell |= basins == other
        merged.append(other)
print('merged basins', merged, '-> nuclei', [ids[m - 2] for m in merged])
cell &= ~ecs
cell = ndi.binary_fill_holes(ndi.binary_opening(cell, iterations=1))
labelled, count = ndi.label(cell)
if count > 1:
    sizes = ndi.sum(cell, labelled, range(1, count + 1))
    cell = labelled == (1 + int(np.argmax(sizes)))
volume = cell.sum() * VOXEL**3
pts = np.argwhere(cell)
print(f'cell volume {volume:.0f} µm³, extent {np.round((pts.max(0) - pts.min(0)) * VOXEL, 1)} µm, touches box edge: {bool(cell[0].any() or cell[-1].any() or cell[:, 0].any() or cell[:, -1].any() or cell[:, :, 0].any() or cell[:, :, -1].any())}')
nuclei_in = [i for i in ids if (cell & (nuc == i)).sum() > 0.5 * (nuc == i).sum()]
print('nuclei inside the cell:', nuclei_in, [round((nuc == i).sum() * VOXEL**3) for i in nuclei_in], 'µm³')
np.savez_compressed(f'{work}/cell.npz', cell=cell, lo=lo, voxel=VOXEL, nuclei=np.array(nuclei_in), basins=basins.astype(np.int16), pm=pm, ecs=ecs, nuc=nuc)

# Slices for checking by eye: membrane green, extracellular grey, nuclei blue, the cell tinted red.
for k in (int(shape[2] * 0.42), int(shape[2] * 0.56), int(shape[2] * 0.7)):
    rgb = np.zeros(shape[:2] + (3,), dtype=np.uint8)
    rgb[ecs[:, :, k]] = 70
    rgb[..., 0] = np.maximum(rgb[..., 0], cell[:, :, k] * 150)
    rgb[..., 1] = np.maximum(rgb[..., 1], pm[:, :, k] * 255)
    rgb[..., 2] = np.maximum(rgb[..., 2], (nuc[:, :, k] > 0) * 255)
    io.imsave(f'{work}/cell_z{k}.png', np.kron(rgb.transpose(1, 0, 2), np.ones((2, 2, 1), dtype=np.uint8)), check_contrast=False)
    print('wrote', f'cell_z{k}.png')
