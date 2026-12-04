"""Turn the segmented hepatocyte into the files the atlas draws: surfaces, micrograph slices, measurements.

usage: python -I build_em_cell.py <tools> <cache> <work dir> <out dir>
Reads <work>/cell_box.npz (written by em_stats.py). Writes <out>/cell.json, <out>/meshes.bin
and <out>/slices/*.jpg. Positions are micrometres from the cell's centre, turned so that
the micrograph slices are horizontal: (x, y, z) of the tissue block becomes (x, z, -y).
"""
import json, os, sys
import numpy as np
tools, cache, work, out = sys.argv[1:5]
sys.path.insert(0, tools)
import zarr_em
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from skimage.measure import marching_cubes, mesh_surface_area
from PIL import Image
import pyfqmr

D, V = 'jrc_mus-liver', 0.128                    # dataset, voxel size in µm
UNIT = 0.002                                     # µm per stored position unit (int16)
box = np.load(f'{work}/cell_box.npz')
cell, mito, er, nuc, ecs, pm = (box[k] for k in ('cell', 'mito', 'er', 'nuc', 'ecs', 'pm'))
mine, origin, nuclei = box['mine'], box['origin'], box['nuclei']
centre = np.argwhere(cell).mean(0)               # voxels, within the box

def to_scene(points_voxel):
    """Voxel coordinates in the box -> micrometres from the cell centre, slices horizontal."""
    p = (np.asarray(points_voxel, dtype=np.float64) - centre) * V
    return np.stack([p[:, 0], p[:, 2], -p[:, 1]], axis=1)

def surface(mask, sigma, step, level, triangles):
    """A smooth surface round a mask, thinned to about the given number of triangles."""
    field = ndi.gaussian_filter(np.pad(mask, 2).astype(np.float32), sigma)
    verts, faces, _, _ = marching_cubes(field, level=level, step_size=step)
    verts -= 2                                    # undo the padding
    area = mesh_surface_area(verts * V, faces)
    if len(faces) > triangles:
        simplifier = pyfqmr.Simplify()
        simplifier.setMesh(verts, faces)
        simplifier.simplify_mesh(target_count=triangles, aggressiveness=7, max_iterations=400, preserve_border=False, verbose=False)
        verts, faces, _ = simplifier.getMesh()
    return np.asarray(verts, dtype=np.float64), np.asarray(faces, dtype=np.int64), float(area)

def vertex_normals(points, faces):
    """Area-weighted normals; `points` are already in the scene's frame."""
    a, b, c = points[faces[:, 0]], points[faces[:, 1]], points[faces[:, 2]]
    face_normal = np.cross(b - a, c - a)
    normals = np.zeros_like(points)
    for k in range(3): np.add.at(normals, faces[:, k], face_normal)
    length = np.linalg.norm(normals, axis=1, keepdims=True)
    return normals / np.maximum(length, 1e-12)

def split(points, faces, limit=65000):
    """Cut a mesh into slabs along x, each small enough for 16-bit indices. Vertices on a cut are repeated."""
    order = np.argsort(points[faces].mean(axis=1)[:, 0])
    faces = faces[order]
    groups, start = [], 0
    while start < len(faces):
        size = min(len(faces) - start, 2 * limit)
        while len(np.unique(faces[start:start + size])) > limit: size = int(size * 0.9)
        chunk = faces[start:start + size]
        keep, local = np.unique(chunk, return_inverse=True)
        groups.append((keep, local.reshape(chunk.shape)))
        start += size
    return groups

blob = bytearray()
def store(array):
    while len(blob) % 4: blob.append(0)
    offset = len(blob); blob.extend(array.tobytes()); return offset

outward = None                                    # whether triangle winding gives outward normals; settled by the cell's own surface

def add_mesh(name, mask, sigma, step, triangles, level=0.5, colour_by=None):
    global outward
    verts, faces, area = surface(mask, sigma, step, level, triangles)
    scene = to_scene(verts)
    normals = vertex_normals(scene, faces)
    if outward is None:
        outward = float((normals * (scene - scene.mean(0))).sum()) > 0
    if not outward:
        faces = faces[:, ::-1]; normals = -normals
    quantised = np.round(scene / UNIT)
    assert np.abs(quantised).max() < 32767, 'positions do not fit in 16 bits'
    quantised = quantised.astype('<i2')
    packed_normals = np.round(normals * 127).astype('i1')
    shade = None
    if colour_by is not None:
        # Each vertex takes the id of the object at the nearest labelled voxel, reduced to a shade.
        idx = np.clip(np.round(verts).astype(int), 0, np.array(colour_by.shape) - 1)
        nearest = ndi.distance_transform_edt(colour_by == 0, return_distances=False, return_indices=True)
        j = nearest[:, idx[:, 0], idx[:, 1], idx[:, 2]]
        ids = colour_by[j[0], j[1], j[2]]
        shade = ((ids.astype(np.uint64) * 2654435761) % 251).astype('u1')
    records = []
    for keep, local in split(scene, faces):
        record = {'vertices': int(len(keep)), 'triangles': int(len(local)), 'positions': store(quantised[keep]),
                  'normals': store(packed_normals[keep]), 'indices': store(local.astype('<u2'))}
        if shade is not None: record['shades'] = store(shade[keep])
        records.append(record)
    print(f'  {name:14s} {len(verts):7d} verts {len(faces):7d} tris in {len(records)} part(s), area {area:8.0f} µm²')
    return {'parts': records, 'areaSquareMicrometres': round(area)}

cell_volume = cell.sum() * V**3
my_mito = np.isin(mito, mine)
labels, counts = np.unique(mito[my_mito], return_counts=True)
mito_volumes = counts * V**3
my_nuclei = np.isin(nuc, nuclei)
# The segmentation's "extracellular space" includes the thin clefts between neighbouring cells.
# Opening it leaves only the wide spaces: the blood sinusoids, with the space of Disse around them.
cross = ndi.generate_binary_structure(3, 1)
sinusoid = ndi.binary_opening(ecs, structure=cross, iterations=5)
near = ndi.binary_dilation(cell, structure=cross, iterations=32) & ~cell   # within about 4 µm of the cell

print('meshes:')
meshes = {
    'cell': add_mesh('cell', cell, 1.5, 2, 50000),
    'nuclei': add_mesh('nuclei', my_nuclei, 1.0, 1, 16000),
    'mitochondria': add_mesh('mitochondria', my_mito, 0.8, 1, 300000, colour_by=np.where(my_mito, mito, 0)),
    'er': add_mesh('er', (er > 0) & cell & ~my_nuclei, 0.8, 1, 130000, level=0.4),
    'sinusoid': add_mesh('sinusoid', sinusoid & near, 1.2, 2, 40000),
}

# Micrograph slices: the raw FIB-SEM image at 64 nm a pixel, one horizontal slice per micrometre.
EM_VOXEL = 0.064
lo_em = np.floor(origin * V / EM_VOXEL).astype(int)
hi_em = lo_em + np.ceil(np.array(cell.shape) * V / EM_VOXEL).astype(int)
em, chunks = zarr_em.read(cache, D, 'recon-1/em/fibsem-uint8/s3', lo_em, hi_em)
print('micrograph box', em.shape, 'from', chunks, 'chunks')
low, high = np.percentile(em[::4, ::4, ::4], (0.5, 99.5))
os.makedirs(f'{out}/slices', exist_ok=True)
for old in os.listdir(f'{out}/slices'): os.remove(f'{out}/slices/{old}')
cell_z = np.flatnonzero(cell.any(axis=(0, 1)))
slices = []
for z_um in np.arange(np.ceil((cell_z[0] - centre[2]) * V) + 1, (cell_z[-1] - centre[2]) * V - 0.5, 1.0):
    k = int(round((z_um / V + centre[2]) * V / EM_VOXEL))
    if not 0 <= k < em.shape[2]: continue
    image = np.clip((em[:, :, k].astype(np.float32) - low) / (high - low), 0, 1)
    # Rows run from high y to low y, so that the picture lies the right way round on a horizontal plane.
    picture = (image.T[::-1] * 255).astype(np.uint8)
    name = f'z{len(slices):02d}.jpg'
    Image.fromarray(picture).save(f'{out}/slices/{name}', quality=82)
    slices.append({'file': name, 'height': round(float(z_um), 3)})
corner = to_scene([[0, 0, 0], np.array(cell.shape, dtype=float)])
extent = {'x': [round(float(corner[0, 0]), 3), round(float(corner[1, 0]), 3)], 'z': [round(float(corner[1, 2]), 3), round(float(corner[0, 2]), 3)]}

centres = [to_scene([np.argwhere(nuc == i).mean(0)])[0] for i in nuclei]
# A point to hang the sinusoid's label on: in the largest stretch of sinusoid beside the cell, the voxel nearest that stretch's middle.
pieces, count = ndi.label(sinusoid & near)
largest = pieces == (1 + int(np.argmax(ndi.sum(sinusoid & near, pieces, range(1, count + 1)))))
candidates = np.argwhere(largest)
sinusoid_point = to_scene([candidates[np.argmin(((candidates - candidates.mean(0)) ** 2).sum(1))]])[0]

manifest = {
    'dataset': D,
    'unitMicrometres': UNIT,
    'frame': 'Micrometres from the centre of the cell. The tissue block\'s (x, y, z) is stored as (x, z, -y), so micrograph slices are horizontal.',
    'boxOriginVoxels': [int(v) for v in origin], 'voxelMicrometres': V,
    'measured': {
        'cellVolume': round(float(cell_volume)), 'cellSurfaceArea': meshes['cell']['areaSquareMicrometres'],
        'nuclei': len(nuclei), 'nucleusVolumes': [round(float(np.count_nonzero(nuc == i) * V**3)) for i in nuclei],
        'mitochondria': int(len(labels)), 'mitochondriaVolume': round(float(mito_volumes.sum())),
        'mitochondriaVolumeFraction': round(float(mito_volumes.sum() / cell_volume), 3),
        'medianMitochondrionVolume': round(float(np.median(mito_volumes)), 2),
        'erVolumeFraction': round(float(((er > 0) & cell).sum() / cell.sum()), 3),
    },
    'nucleusCentres': [[round(float(v), 2) for v in c] for c in centres],
    'sinusoidPoint': [round(float(v), 2) for v in sinusoid_point],
    'meshes': meshes,
    'slices': {'pixelMicrometres': EM_VOXEL, 'extent': extent, 'planes': slices},
}
with open(f'{out}/meshes.bin', 'wb') as handle: handle.write(blob)
with open(f'{out}/cell.json', 'w') as handle: json.dump(manifest, handle, indent=1)
print(json.dumps(manifest['measured'], indent=1))
print(f"meshes.bin {len(blob) / 1e6:.1f} MB, {len(slices)} slices, {sum(os.path.getsize(f'{out}/slices/{s['file']}') for s in slices) / 1e6:.1f} MB of slices")
