"""Minimal reader for the atom_site table of an mmCIF file (gzipped). Data only: nothing is executed."""
import gzip

def _tokens(line):
    out, i, n = [], 0, len(line)
    while i < n:
        c = line[i]
        if c.isspace():
            i += 1
        elif c in "'\"":
            j = i + 1
            # A quoted value ends at the same quote followed by whitespace or end of line.
            while j < n and not (line[j] == c and (j + 1 == n or line[j + 1].isspace())):
                j += 1
            out.append(line[i + 1:j]); i = j + 1
        else:
            j = i
            while j < n and not line[j].isspace():
                j += 1
            out.append(line[i:j]); i = j
    return out

def read_atoms(path):
    """Atoms of the first model, as dicts. Alternate locations other than the first are dropped."""
    columns, atoms, in_loop, first_model = [], [], False, None
    with gzip.open(path, 'rt') as handle:
        for line in handle:
            if line.startswith('_atom_site.'):
                columns.append(line.strip().split('.')[1]); in_loop = True
            elif in_loop:
                if line.startswith('#') or line.startswith('loop_') or line.startswith('_'):
                    break
                row = dict(zip(columns, _tokens(line.rstrip('\n'))))
                model = row.get('pdbx_PDB_model_num', '1')
                first_model = first_model or model
                if model != first_model or row.get('label_alt_id', '.') not in ('.', '?', 'A'):
                    continue
                atoms.append({
                    'het': row['group_PDB'] == 'HETATM', 'element': row['type_symbol'].capitalize(), 'name': row['label_atom_id'],
                    'residue': row['label_comp_id'], 'chain': row['auth_asym_id'], 'number': row['auth_seq_id'],
                    'xyz': (float(row['Cartn_x']), float(row['Cartn_y']), float(row['Cartn_z'])),
                })
    return atoms
