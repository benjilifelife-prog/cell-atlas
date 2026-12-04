"""Read label volumes from the public OpenOrganelle bucket (N5 format, blosc-compressed).

Blocks are fetched with curl into a local cache and decoded as data; nothing fetched is executed.
"""
import json, os, struct, subprocess
import numpy as np
from numcodecs import Blosc

BUCKET = 'https://janelia-cosem-datasets.s3.amazonaws.com'
_blosc = Blosc()

def _curl(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['curl', '-sS', '--fail', '--max-time', '120', '-o', path, url], check=False, capture_output=True)

def attributes(cache, dataset, array):
    path = f'{cache}/{dataset}/{array}/attributes.json'
    if not os.path.exists(path):
        _curl(f'{BUCKET}/{dataset}/{dataset}.n5/{array}/attributes.json', path)
    return json.load(open(path))

def fetch_blocks(cache, dataset, array, grid_positions):
    """Download the blocks not yet cached, many at a time. A block that does not exist is all zeros."""
    wanted = []
    for g in grid_positions:
        path = f'{cache}/{dataset}/{array}/{g[0]}/{g[1]}/{g[2]}'
        if not os.path.exists(path) and not os.path.exists(path + '.missing'):
            wanted.append((g, path))
    for start in range(0, len(wanted), 200):
        config = ''
        for g, path in wanted[start:start + 200]:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            config += f'url = "{BUCKET}/{dataset}/{dataset}.n5/{array}/{g[0]}/{g[1]}/{g[2]}"\noutput = "{path}"\n'
        subprocess.run(['curl', '-sS', '--fail', '--parallel', '--parallel-max', '24', '--max-time', '600', '--config', '-'],
                       input=config, text=True, capture_output=True)
        for g, path in wanted[start:start + 200]:
            if not os.path.exists(path):
                open(path + '.missing', 'w').close()
    return len(wanted)

def read(cache, dataset, array, lo=None, hi=None):
    """The array (or the box lo..hi in voxels, x y z) as a numpy array indexed [x, y, z]."""
    a = attributes(cache, dataset, array)
    dims, block = a['dimensions'], a['blockSize']
    dtype = np.dtype(a['dataType']).newbyteorder('>')
    lo = [0, 0, 0] if lo is None else [max(0, int(v)) for v in lo]
    hi = dims if hi is None else [min(d, int(v)) for d, v in zip(dims, hi)]
    g0 = [l // b for l, b in zip(lo, block)]
    g1 = [(h - 1) // b for h, b in zip(hi, block)]
    grid = [(x, y, z) for x in range(g0[0], g1[0] + 1) for y in range(g0[1], g1[1] + 1) for z in range(g0[2], g1[2] + 1)]
    fetch_blocks(cache, dataset, array, grid)
    out = np.zeros([h - l for l, h in zip(lo, hi)], dtype=a['dataType'])
    for g in grid:
        path = f'{cache}/{dataset}/{array}/{g[0]}/{g[1]}/{g[2]}'
        if not os.path.exists(path):
            continue
        raw = open(path, 'rb').read()
        mode, ndim = struct.unpack('>HH', raw[:4])
        shape = struct.unpack('>' + 'I' * ndim, raw[4:4 + 4 * ndim])
        offset = 4 + 4 * ndim + (4 if mode == 1 else 0)
        data = np.frombuffer(_blosc.decode(raw[offset:]), dtype=dtype).reshape(shape[::-1]).transpose(2, 1, 0)
        start = [gi * b for gi, b in zip(g, block)]
        src = tuple(slice(max(l - s, 0), min(h - s, n)) for l, h, s, n in zip(lo, hi, start, shape))
        dst = tuple(slice(max(s - l, 0), max(s - l, 0) + (sl.stop - sl.start)) for s, l, sl in zip(start, lo, src))
        out[dst] = data[src]
    return out, a
