"""Collect what the public databases say about each entry, for the atlas's review screen.

usage: python3 tools/fetch_review_evidence.py <data dir>

For every reaction it fetches the UniProt entry, the Rhea reaction, the KEGG reaction and
the Reactome reaction that the atlas cites, and for every inherited disease the diseases
UniProt lists for the gene. It writes <data dir>/review/evidence.json: the databases' own
wording, plus simple automatic comparisons with what the atlas says. These comparisons are
an aid to checking by hand. They do not verify anything and this script never changes
a "verified" flag. Uses curl; needs no Python packages.
"""
import datetime, glob, json, re, subprocess, sys

data = sys.argv[1]

def curl(url, *args):
    return subprocess.run(['curl', '-sS', '--max-time', '90', *args, url], capture_output=True, text=True).stdout

def curl_many(urls):
    """Fetch several URLs at once; returns their bodies in order."""
    marker = '\n@@@END@@@\n'
    config = ''.join(f'url = "{u}"\nwrite-out = "{marker.encode("unicode_escape").decode()}"\n' for u in urls)
    out = subprocess.run(['curl', '-sS', '--max-time', '120', '--parallel', '--parallel-max', '6', '--config', '-'], input=config, capture_output=True, text=True).stdout
    # Parallel transfers finish in any order, so fetch one at a time when order matters.
    return None if out.count(marker) != len(urls) else out.split(marker)[:-1]

reactions = [r for f in sorted(glob.glob(f'{data}/reactions/*.json')) for r in json.load(open(f))]
organelles = {o['id']: o for o in json.load(open(f'{data}/organelles.json'))}
perturbations = json.load(open(f'{data}/perturbations.json'))

# Words that a UniProt location must contain for the atlas's organelle to agree with it.
LOCATION_WORDS = {
    'mitochondrion': ['mitochondri'], 'cytosol': ['cytoplasm', 'cytosol'], 'nucleus': ['nucleus', 'nucleoplasm', 'chromosome'],
    'nucleolus': ['nucleolus'], 'rough-er': ['endoplasmic reticulum'], 'smooth-er': ['endoplasmic reticulum'], 'golgi': ['golgi'],
    'lysosome': ['lysosom'], 'peroxisome': ['peroxisom'], 'plasma-membrane': ['cell membrane', 'plasma membrane'],
    'cytoskeleton': ['cytoskeleton', 'microtubule'], 'endosome': ['endosome'], 'vesicle': ['vesicle'], 'lipid-droplet': ['lipid droplet'],
}

# ---- UniProt ----
def uniprot_entries(query_field, values):
    found = {}
    for start in range(0, len(values), 60):
        chunk = values[start:start + 60]
        if query_field == 'accession':
            url = 'https://rest.uniprot.org/uniprotkb/accessions?accessions=' + ','.join(chunk) + '&format=json'
        else:
            q = '(' + ' OR '.join(f'gene_exact:{g}' for g in chunk) + ') AND organism_id:9606 AND reviewed:true'
            url = 'https://rest.uniprot.org/uniprotkb/search?format=json&size=200&query=' + q.replace(' ', '%20')
        for entry in json.loads(curl(url)).get('results', []):
            comments = entry.get('comments', [])
            description = entry.get('proteinDescription', {})
            names = [description.get('recommendedName', {})] + description.get('alternativeNames', [])
            ec = {e['value'] for n in names for e in n.get('ecNumbers', [])}
            activities = []
            for c in comments:
                if c['commentType'] != 'CATALYTIC ACTIVITY': continue
                reaction = c.get('reaction', {})
                rhea = [x['id'] for x in reaction.get('reactionCrossReferences', []) if x['database'] == 'Rhea' and x['id'].startswith('RHEA:')]
                if reaction.get('ecNumber'): ec.add(reaction['ecNumber'])
                activities.append({'reaction': reaction.get('name', ''), 'rhea': rhea, 'ec': reaction.get('ecNumber')})
            record = {
                'accession': entry['primaryAccession'],
                'reviewed': 'reviewed' in entry.get('entryType', '').lower() and 'unreviewed' not in entry.get('entryType', '').lower(),
                'organism': entry.get('organism', {}).get('scientificName'),
                'proteinName': description.get('recommendedName', {}).get('fullName', {}).get('value'),
                'gene': (entry.get('genes') or [{}])[0].get('geneName', {}).get('value'),
                'ec': sorted(ec),
                'locations': sorted({loc['location']['value'] for c in comments if c['commentType'] == 'SUBCELLULAR LOCATION' for loc in c.get('subcellularLocations', [])}),
                'activities': activities,
                'diseases': [{'name': c['disease'].get('diseaseId'), 'acronym': c['disease'].get('acronym'),
                              'mim': int(c['disease']['diseaseCrossReference']['id']) if c['disease'].get('diseaseCrossReference', {}).get('database') == 'MIM' else None}
                             for c in comments if c['commentType'] == 'DISEASE' and 'disease' in c],
            }
            found[record['accession'] if query_field == 'accession' else record['gene']] = record
    return found

accessions = sorted({r['enzyme']['uniprotId'] for r in reactions if r['enzyme']['uniprotId']})
by_accession = uniprot_entries('accession', accessions)
print('UniProt entries', len(by_accession), 'of', len(accessions))
genes = sorted({p['gene'] for p in perturbations if p.get('gene')})
by_gene = uniprot_entries('gene', genes)
print('UniProt genes for diseases', len(by_gene), 'of', len(genes))

# ---- Rhea ----
rhea = {}
for r in reactions:
    rid = r['sources']['rheaId']
    if not rid or rid in rhea: continue
    rows = curl(f'https://www.rhea-db.org/rhea?query={rid.replace(":", "%3A")}&columns=rhea-id,equation&format=tsv&limit=10').strip().split('\n')[1:]
    match = [row.split('\t') for row in rows if row.split('\t')[0] == rid]
    rhea[rid] = {'id': rid, 'equation': match[0][1]} if match else None
print('Rhea', sum(1 for v in rhea.values() if v), 'of', len(rhea))

# ---- KEGG ----
kegg = {}
ids = sorted({r['sources']['keggId'] for r in reactions if r['sources']['keggId']})
for start in range(0, len(ids), 10):
    text = curl('https://rest.kegg.jp/get/' + '+'.join('rn:' + i for i in ids[start:start + 10]))
    for block in text.split('///'):
        entry = re.search(r'^ENTRY\s+(R\d{5})', block, re.M)
        if not entry: continue
        field = lambda name: ' '.join(m.strip() for m in re.findall(rf'^{name}\s+(.+(?:\n\s{{12}}.+)*)', block, re.M)[:1]).replace('\n', ' ')
        kegg[entry.group(1)] = {'id': entry.group(1), 'name': re.sub(r'\s+', ' ', field('NAME')), 'definition': re.sub(r'\s+', ' ', field('DEFINITION')),
                                'enzymes': re.sub(r'\s+', ' ', field('ENZYME')).split()}
print('KEGG', len(kegg), 'of', len(ids))

# ---- Reactome ----
reactome = {}
for rid in sorted({r['sources']['reactomeId'] for r in reactions if r['sources']['reactomeId']}):
    try:
        entry = json.loads(curl(f'https://reactome.org/ContentService/data/query/{rid}', '-H', 'Accept: application/json'))
        reactome[rid] = {'id': rid, 'name': entry.get('displayName'), 'species': entry.get('speciesName'),
                         'compartments': [c.get('displayName') for c in entry.get('compartment', []) if isinstance(c, dict)], 'kind': entry.get('schemaClass')}
    except Exception:
        reactome[rid] = None
print('Reactome', sum(1 for v in reactome.values() if v), 'of', len(reactome))

def ec_agrees(ours, theirs):
    """An incomplete number such as 3.6.5.- agrees with any number that starts the same way."""
    stem = ours.rstrip('-').rstrip('.')
    return any(t == ours or t.startswith(stem + '.') or t.rstrip('-').rstrip('.') == stem for t in theirs)

out_reactions = {}
for r in reactions:
    e, s = r['enzyme'], r['sources']
    u = by_accession.get(e['uniprotId']) if e['uniprotId'] else None
    checks = []
    def check(label, ok, detail): checks.append({'label': label, 'ok': ok, 'detail': detail})
    if e['uniprotId']:
        if not u:
            check('UniProt accession exists', False, f"{e['uniprotId']} was not returned by UniProt.")
        else:
            check('UniProt entry is a reviewed human protein', bool(u['reviewed'] and u['organism'] == 'Homo sapiens'), f"{u['organism']}, {'reviewed' if u['reviewed'] else 'unreviewed'}.")
            check('Gene symbol matches UniProt', u['gene'] == e['gene'], f"UniProt: {u['gene']}. Atlas: {e['gene']}.")
            if e['ecNumber']:
                check('EC number is the one UniProt gives', ec_agrees(e['ecNumber'], u['ec']), f"UniProt: {', '.join(u['ec']) or 'none'}. Atlas: {e['ecNumber']}.")
            if s['rheaId']:
                listed = sorted({x for a in u['activities'] for x in a['rhea']})
                check('Rhea reaction is listed for this protein in UniProt', s['rheaId'] in listed, f"Atlas: {s['rheaId']}. UniProt lists {len(listed)} Rhea reaction(s) for it.")
            words = LOCATION_WORDS.get(r['organelle'])
            if words and u['locations']:
                agree = any(w in loc.lower() for w in words for loc in u['locations'])
                check('Location agrees with UniProt', agree, f"UniProt: {'; '.join(u['locations'])}. Atlas: {organelles[r['organelle']]['name']}.")
            elif words:
                check('Location agrees with UniProt', None, 'UniProt gives no subcellular location for this protein.')
    if s['rheaId']:
        check('Rhea reaction exists', rhea.get(s['rheaId']) is not None, s['rheaId'])
    k = kegg.get(s['keggId']) if s['keggId'] else None
    if s['keggId']:
        check('KEGG reaction exists', k is not None, s['keggId'])
        if k and e['ecNumber']:
            check('KEGG links the reaction to the same EC number', ec_agrees(e['ecNumber'], k['enzymes']), f"KEGG: {', '.join(k['enzymes']) or 'none'}. Atlas: {e['ecNumber']}.")
    x = reactome.get(s['reactomeId']) if s['reactomeId'] else None
    if s['reactomeId']:
        check('Reactome entry is a human reaction', bool(x and x['species'] == 'Homo sapiens'), f"{x['species'] if x else 'not found'}{', ' + x['kind'] if x else ''}.")
    record = {'checks': checks}
    if u: record['uniprot'] = {k2: u[k2] for k2 in ('accession', 'proteinName', 'gene', 'ec', 'locations', 'activities')}
    if s['rheaId'] and rhea.get(s['rheaId']): record['rhea'] = rhea[s['rheaId']]
    if k: record['kegg'] = k
    if x: record['reactome'] = x
    out_reactions[r['id']] = record

out_perturbations = {}
for p in perturbations:
    if p['kind'] != 'disease': continue
    u = by_gene.get(p['gene'])
    checks = []
    if not u:
        checks.append({'label': 'Gene has a reviewed human UniProt entry', 'ok': False, 'detail': p['gene']})
    else:
        mims = [d['mim'] for d in u['diseases']]
        checks.append({'label': 'OMIM number is one UniProt lists for this gene', 'ok': p['omimId'] in mims,
                       'detail': f"Atlas: {p['omimId']}. UniProt lists: {', '.join(str(m) for m in mims if m) or 'none'}."})
    out_perturbations[p['id']] = {'checks': checks, 'uniprot': {'accession': u['accession'], 'gene': u['gene'], 'diseases': u['diseases']} if u else None}

result = {
    'fetchedOn': datetime.date.today().isoformat(),
    'note': 'What UniProt, Rhea, KEGG and Reactome returned on the date above, with automatic comparisons against the atlas. An aid to checking by hand, not a verification.',
    'reactions': out_reactions, 'perturbations': out_perturbations,
}
with open(f'{data}/review/evidence.json', 'w') as handle:
    json.dump(result, handle, indent=1, ensure_ascii=False)
failed = [(rid, c['label'], c['detail']) for rid, rec in {**out_reactions, **out_perturbations}.items() for c in rec['checks'] if c['ok'] is False]
print(f'{sum(len(r["checks"]) for r in out_reactions.values())} checks on reactions, {len(failed)} disagreements in all:')
for item in failed: print('  ', *item, sep=' | ')
