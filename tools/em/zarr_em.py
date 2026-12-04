"""Read a box of the raw FIB-SEM volume (zarr v2, zstd-compressed chunks) from the public bucket."""
import json, os, subprocess
import numpy as np
from numcodecs import Zstd

BUCKET = 'https://janelia-cosem-datasets.s3.amazonaws.com'
_zstd = Zstd()

def read(cache, dataset, array, lo, hi):
    """The box lo..hi (voxels, in x y z order) as an array indexed [x, y, z]."""
    base = f'{dataset}/{dataset}.zarr/{array}'
    meta_path = f'{cache}/{base}/.zarray'
    if not os.path.exists(meta_path):
        os.makedirs(os.path.dirname(meta_path), exist_ok=True)
        subprocess.run(['curl', '-sS', '--fail', '--max-time', '60', '-o', meta_path, f'{BUCKET}/{base}/.zarray'], check=True)
    meta = json.load(open(meta_path))
    chunk, shape = meta['chunks'], meta['shape']                      # both z y x
    zlo, zhi = [int(lo[2]), int(lo[1]), int(lo[0])], [min(int(hi[2]), shape[0]), min(int(hi[1]), shape[1]), min(int(hi[0]), shape[2])]
    grid = [(z, y, x) for z in range(zlo[0] // chunk[0], (zhi[0] - 1) // chunk[0] + 1)
            for y in range(zlo[1] // chunk[1], (zhi[1] - 1) // chunk[1] + 1) for x in range(zlo[2] // chunk[2], (zhi[2] - 1) // chunk[2] + 1)]
    config = ''
    for g in grid:
        path = f'{cache}/{base}/{g[0]}/{g[1]}/{g[2]}'
        if not os.path.exists(path):
            os.makedirs(os.path.dirname(path), exist_ok=True)
            config += f'url = "{BUCKET}/{base}/{g[0]}/{g[1]}/{g[2]}"\noutput = "{path}"\n'
    if config:
        subprocess.run(['curl', '-sS', '--fail', '--parallel', '--parallel-max', '16', '--max-time', '1200', '--config', '-'], input=config, text=True, capture_output=True)
    out = np.zeros([h - l for l, h in zip(zlo, zhi)], dtype=meta['dtype'])
    for g in grid:
        path = f'{cache}/{base}/{g[0]}/{g[1]}/{g[2]}'
        if not os.path.exists(path): continue
        data = np.frombuffer(_zstd.decode(open(path, 'rb').read()), dtype=meta['dtype']).reshape(chunk)
        start = [gi * c for gi, c in zip(g, chunk)]
        src = tuple(slice(max(l - s, 0), min(h - s, c)) for l, h, s, c in zip(zlo, zhi, start, chunk))
        dst = tuple(slice(max(s - l, 0), max(s - l, 0) + (sl.stop - sl.start)) for s, l, sl in zip(start, zlo, src))
        out[dst] = data[src]
    return out.transpose(2, 1, 0), len(grid)
