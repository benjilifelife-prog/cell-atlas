"""Reduce PDB entries to the compact JSON the atlas draws from.

usage: python3 -I build_structures.py <tools dir> <raw dir> <out dir>

Reads <raw>/<ID>/<ID>.cif.gz, asks the RCSB for each entry's title, method and citation,
and writes <out>/<id>.json. Coordinates are rotated into a frame that suits each structure
and stored as integers in units of 0.1 Å.
"""
import json, subprocess, sys
import numpy as np

tools, raw, out = sys.argv[1:4]
sys.path.insert(0, tools)
from cif import read_atoms

IDS = ['6DPU', '3J8Y', '6T1Y', '7TPT', '1JFF', '1KX5']
COVALENT = {'C': 0.76, 'N': 0.71, 'O': 0.66, 'P': 1.07, 'S': 1.05, 'F': 0.57}

QUERY = '''{ entries(entry_ids: %s) { rcsb_id struct { title } exptl { method } rcsb_entry_info { resolution_combined }
  rcsb_primary_citation { pdbx_database_id_DOI year journal_abbrev title }
  polymer_entities { rcsb_polymer_entity { pdbx_description } rcsb_polymer_entity_container_identifiers { auth_asym_ids } rcsb_entity_source_organism { scientific_name } }
  nonpolymer_entities { nonpolymer_comp { chem_comp { id name } } } } }''' % json.dumps(IDS)
reply = subprocess.run(['curl', '-sS', '--max-time', '60', '-G', 'https://data.rcsb.org/graphql', '--data-urlencode', 'query=' + QUERY],
                       capture_output=True, text=True, check=True).stdout
entries = {e['rcsb_id']: e for e in json.loads(reply)['data']['entries']}

def unit(v):
    return v / np.linalg.norm(v)

def frame_from(x_axis, y_hint):
    """Right-handed rotation whose rows are the new x, y and z axes; y is y_hint made perpendicular to x."""
    x = unit(x_axis)
    y = unit(y_hint - np.dot(y_hint, x) * x)
    return np.array([x, y, np.cross(x, y)])

def centroid(atoms, chain, residue=None):
    pts = [a['xyz'] for a in atoms if a['chain'] == chain and ((residue is None and not a['het']) or a['residue'] == residue)]
    assert pts, (chain, residue)
    return np.mean(pts, axis=0)

def principal_frame(points):
    centred = points - points.mean(axis=0)
    _, _, axes = np.linalg.svd(centred, full_matrices=False)
    x, y = axes[0], axes[1]
    return np.array([x, y, np.cross(x, y)])

def orient(entry_id, atoms):
    """Returns (origin, rotation, description of the frame, extra facts for the app)."""
    polymer = np.array([a['xyz'] for a in atoms if not a['het']])
    if entry_id == '6DPU':
        # The middle protofilament is K(alpha) - B(beta) - A(alpha) - H(beta). Every tubulin holds its
        # nucleotide on its plus-end side, which is how the direction of the plus end is found here.
        plus = centroid(atoms, 'A') - centroid(atoms, 'K')
        assert np.dot(centroid(atoms, 'K', 'GTP') - centroid(atoms, 'K'), plus) > 0, 'GTP of alpha K should face beta B'
        assert np.dot(centroid(atoms, 'B', 'G2P') - centroid(atoms, 'B'), plus) > 0, 'GMPCPP of beta B should face alpha A'
        assert np.dot(centroid(atoms, 'H') - centroid(atoms, 'A'), plus) > 0
        # The middle protofilament bulges away from its two neighbours: that way is outward.
        outward = centroid(atoms, 'A') - (centroid(atoms, 'E') + centroid(atoms, 'C')) / 2
        rotation = frame_from(plus, outward)
        origin = centroid(atoms, 'B', 'G2P')
        contact = rotation @ ((centroid(atoms, 'B') + centroid(atoms, 'A')) / 2 - origin)
        return origin, rotation, 'x: toward the plus end; y: toward the outside of the microtubule; origin: the GMPCPP bound to beta-tubulin chain B', {
            'protofilament': ['K', 'B', 'A', 'H'],
            'dimer': {'alpha': 'K', 'beta': 'B', 'nextAlpha': 'A'},
            # Where the contact between chains B and A lies, in this frame (0.1 Å).
            'interDimerContact': [int(round(v * 10)) for v in contact],
        }
    if entry_id in ('3J8Y', '1JFF'):
        plus = centroid(atoms, 'B') - centroid(atoms, 'A')
        # Chains A and B are one dimer only if alpha's buried GTP lies between them.
        assert np.dot(centroid(atoms, 'A', 'GTP') - centroid(atoms, 'A'), plus) > 0, 'chains A and B are not one dimer'
        if entry_id == '3J8Y':
            tubulin = (centroid(atoms, 'A') + centroid(atoms, 'B')) / 2
            return polymer.mean(axis=0), frame_from(plus, centroid(atoms, 'K') - tubulin), 'x: toward the plus end; y: from tubulin toward the kinesin, which is the outside of the microtubule', {}
        axes = principal_frame(polymer)
        return polymer.mean(axis=0), frame_from(plus, axes[1]), 'x: from alpha- toward beta-tubulin, the plus-end direction', {}
    if entry_id == '1KX5':
        # The nucleosome is a disc. Its thinnest dimension is the axis the DNA winds around, and
        # the middle base pair of the DNA lies on the dyad, the disc's axis of twofold symmetry.
        phosphates = {chain: [a for a in atoms if a['chain'] == chain and a['name'] == 'P'] for chain in ('I', 'J')}
        middle = np.mean([p[len(p) // 2]['xyz'] for p in phosphates.values()], axis=0)
        centre = polymer.mean(axis=0)
        winding = principal_frame(polymer)[2]
        dyad = middle - centre
        assert abs(np.dot(unit(dyad), winding)) < 0.2, 'the dyad should lie in the plane of the disc'
        return centre, frame_from(np.cross(dyad, winding), dyad), 'z: the axis the DNA winds around; y: the dyad axis, toward the middle of the DNA', {}
    return polymer.mean(axis=0), principal_frame(polymer), 'x: the longest dimension of the assembly', {}

def ints(points):
    return [int(round(v * 10)) for v in np.asarray(points).reshape(-1)]

for entry_id in IDS:
    atoms = [a for a in read_atoms(f'{raw}/{entry_id}/{entry_id}.cif.gz') if a['element'] != 'H' and a['residue'] != 'HOH']
    meta = entries[entry_id]
    ligand_names = {n['nonpolymer_comp']['chem_comp']['id']: n['nonpolymer_comp']['chem_comp']['name'].title() for n in meta['nonpolymer_entities'] or []}
    # Modified amino acids inside a chain are marked like ligands in the file, but belong to the chain.
    for a in atoms:
        a['het'] = a['het'] and a['residue'] in ligand_names
    origin, rotation, frame, facts = orient(entry_id, atoms)
    place = lambda xyz: rotation @ (np.array(xyz) - origin)

    described = {}
    for entity in meta['polymer_entities']:
        organism = (entity['rcsb_entity_source_organism'] or [{}])[0].get('scientific_name')
        for chain in entity['rcsb_polymer_entity_container_identifiers']['auth_asym_ids']:
            described[chain] = (entity['rcsb_polymer_entity']['pdbx_description'], organism)

    chains = []
    for chain in dict.fromkeys(a['chain'] for a in atoms if not a['het']):
        own = [a for a in atoms if a['chain'] == chain and not a['het']]
        trace = [a for a in own if a['name'] == 'CA']
        # A strand of DNA or RNA has no alpha carbons; its path is traced through its phosphorus atoms.
        nucleic = not trace
        if nucleic: trace = [a for a in own if a['name'] == 'P']
        # Stretches of chain that could not be modelled leave gaps in the trace.
        breaks = [i for i in range(1, len(trace)) if np.linalg.norm(np.subtract(trace[i]['xyz'], trace[i - 1]['xyz'])) > (8.5 if nucleic else 4.3)]
        description, organism = described[chain]
        chains.append({
            'id': chain, 'description': description, 'organism': organism, 'residues': len(trace), **({'nucleic': True} if nucleic else {}),
            'elements': ''.join(a['element'] if a['element'] in 'CNOS' else 'X' for a in own),
            'xyz': ints([place(a['xyz']) for a in own]),
            'trace': ints([place(a['xyz']) for a in trace]), 'breaks': breaks,
        })

    groups = {}
    for a in atoms:
        if a['het']: groups.setdefault((a['chain'], a['residue'], a['number']), []).append(a)
    ligands = []
    for (chain, residue, number), members in groups.items():
        if len(members) == 1: continue
        # A lone metal ion beside a nucleotide belongs with it.
        for (c2, r2, n2), single in groups.items():
            if len(single) == 1 and c2 == chain and min(np.linalg.norm(np.subtract(single[0]['xyz'], m['xyz'])) for m in members) < 6:
                members = members + single
        bonds = []
        for i in range(len(members)):
            for j in range(i + 1, len(members)):
                ri, rj = COVALENT.get(members[i]['element']), COVALENT.get(members[j]['element'])
                if ri and rj and np.linalg.norm(np.subtract(members[i]['xyz'], members[j]['xyz'])) < ri + rj + 0.45:
                    bonds.append([i, j])
        ligands.append({'id': residue, 'name': ligand_names.get(residue, residue), 'chain': chain,
                        'atoms': [m['name'] for m in members], 'elements': [m['element'] for m in members],
                        'xyz': ints([place(m['xyz']) for m in members]), 'bonds': bonds})

    citation = meta['rcsb_primary_citation'] or {}
    result = {
        'id': entry_id,
        'source': {
            'title': meta['struct']['title'], 'method': meta['exptl'][0]['method'].capitalize(),
            'resolutionAngstrom': (meta['rcsb_entry_info']['resolution_combined'] or [None])[0],
            'journal': citation.get('journal_abbrev'), 'year': citation.get('year'), 'doi': citation.get('pdbx_database_id_DOI'),
            'url': f'https://www.rcsb.org/structure/{entry_id}',
        },
        'unit': '0.1 Å', 'frame': frame, **facts, 'chains': chains, 'ligands': ligands,
    }
    path = f'{out}/{entry_id.lower()}.json'
    with open(path, 'w') as handle:
        json.dump(result, handle, ensure_ascii=False, separators=(',', ':'))
    total = sum(len(c['elements']) for c in chains)
    print(f"{entry_id}: {len(chains)} chains, {total} atoms, {len(ligands)} ligands ({', '.join(sorted({l['id'] for l in ligands}))}), frame: {frame[:50]}", facts.get('interDimerContact', ''))
