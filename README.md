# Cell Atlas

**[Open the live atlas](https://benjilifelife-prog.github.io/cell-atlas/)** (a laptop or
desktop with a recent browser works best; nothing to install).

![The hepatocyte cut open, with every organelle labelled](docs/screenshots/overview.jpg)

An interactive 3D atlas of a human liver cell (hepatocyte) and 135 of the reactions that
keep it alive. Click an organelle to fly inside it, see which reactions happen in which
compartment, and open any reaction for its equation, enzyme, regulators and a short
explanation. Then experiment: grow and poison microtubules, break a step and watch what
fails, switch between fed and fasted, ride a kinesin, stain the cell, watch it divide,
zoom out to the liver lobule or in to a single GTP molecule.

| | |
| --- | --- |
| ![Inside a mitochondrion, with ATP synthase open](docs/screenshots/reaction.jpg) Inside an organelle: every reaction in its compartment, with its equation, enzyme and database IDs. | ![A real hepatocyte reconstructed from electron micrographs](docs/screenshots/real-cell.jpg) A real hepatocyte, reconstructed from a published electron-microscopy volume, with the micrographs themselves. |
| ![A nucleosome drawn from its atomic coordinates](docs/screenshots/nucleosome.jpg) Chromosome packing, through a real nucleosome (PDB 1KX5) drawn atom by atom. | ![A cell in metaphase](docs/screenshots/dividing-cell.jpg) The dividing cell: a spindle that can be broken to see what the checkpoint does. |
| ![The cell cycle stopped at the restriction point by DNA damage](docs/screenshots/cell-cycle.jpg) Cell cycle control: damage the DNA, or take away p53, and see where the cell stops. | |

It is an educational visualisation, not a physical simulation. Almost everything is drawn
with procedural geometry. The exceptions are six structures from the Protein
Data Bank and one real hepatocyte reconstructed from a published electron microscopy
volume; both are saved in the repository. Nothing is downloaded at run time.

There is no backend. The dev server does two small jobs that a web page cannot: it
passes the "Ask" tab's questions to Claude (only if you give it an API key), and it saves
a `verified` flag to the data files when you press the button on the review screen.

## Who made this, and how far to trust it

I'm Brandon Cunningham, a molecular, cell and developmental biology student at UC Santa
Cruz. I designed and directed this project and am checking its data; the code was written
with an AI coding assistant (Claude Code), one milestone at a time, and the commit history
records that.

Every reaction, disease, journey and lecture starts with `verified: false`, and stays
that way until I have checked it by hand against its sources. The review screen in the
app shows how far that has got. Identifiers were looked up in UniProt, Rhea, KEGG and
Reactome, never written from memory; where one could not be confirmed it is left empty
and listed in [`data/NEEDS_REVIEW.md`](data/NEEDS_REVIEW.md). The explanations, equations
and regulators were written from general knowledge and are drafts until checked. Treat
anything unverified as a study aid, not a reference.

## Run it

The live copy above needs nothing. To run your own, which also gives you the tutor and
lets you mark entries as verified:

Built and tested with Node 24.

```sh
npm install
npm run dev            # start the app, then open the address it prints
npm run validate:data  # check everything in /data
npm test               # all tests
npm run build          # typecheck and build to /dist
```

## Using it

- **Overview.** Drag to orbit, scroll to zoom. Click an organelle or its label to fly in.
  Escape steps back out.
- **Inside an organelle.** Numbered markers show where each reaction happens. Click one,
  or pick it from the list on the left, to open its panel. The buttons at the bottom of
  the panel walk through the pathway step by step, crossing to other organelles when
  the pathway does.
- **Sidebar.** Search by reaction, enzyme, gene symbol, database ID or metabolite. Filter
  by pathway or organelle. With a pathway selected, arcs show where it passes from one
  organelle to another.
- **Toolbar.** Switch motion and labels on and off, and set the cell's metabolic state.

### Study tools (the sidebar's tabs)

- **Course.** A cell biology course, lecture by lecture. Each learning objective has a
  short answer and buttons that go to the reaction, view, journey or disease in the atlas
  that shows it, and each lecture has its own practice questions for the Quiz tab.
- **Journeys.** Follow one molecule from stop to stop, with a line of narration at each:
  a glucose into glycogen, a fatty acid during a fast, a secreted protein from gene to
  bloodstream, and others.
- **Break it.** Apply a toxin, a drug or an inherited disease. The step it hits turns
  red, the organelles caught up in the consequences pulse while the rest are ghosted, and
  the consequences are listed in order as places to fly to. A reaction's panel also lists
  what can break it.
- **Quiz.** Questions generated from the data. Set a pathway or organelle filter to be
  quizzed on that alone. "Where does this happen?" can be answered by clicking the
  organelle in the cell.
- **Ask.** A tutor that answers from the atlas's own data and links each answer back to
  the reaction, organelle, toxin or structure it is about. See "The tutor" below.
- **Fed / Fasted** (toolbar). Reaction markers grow or shrink, pathways and steps are
  marked up or down with the reason, and the glycogen store fills or empties.

### The cytoskeleton lab

Click the cytoskeleton. Instead of a still picture it opens three live experiments:

- **Microtubule dynamics:** growth under a GTP cap, catastrophe, shrinking and rescue.
  Change free tubulin and the hydrolysis rate; add paclitaxel, nocodazole or colchicine.
- **Actin at the leading edge:** filaments growing against a membrane, Arp2/3 branching,
  capping, ageing from ATP- to ADP-actin, and disassembly from the back. Remove
  regulators one at a time; add cytochalasin, latrunculin or phalloidin.
- **Motor proteins:** kinesin-1, dynein and myosin V stepping on tracks drawn to one
  scale, with the current stage of each one's ATP cycle highlighted.

These are small stochastic models tuned to show textbook behaviour. Their rate constants
are not measurements.

A fourth tab, **Real structures**, shows experimentally determined structures drawn from
their deposited atoms: a patch of microtubule wall, kinesin-1 on tubulin, an actin
filament held by phalloidin, the Arp2/3 branch junction, and tubulin with paclitaxel
bound. Switch between all atoms and a backbone trace that reveals the nucleotides and
drugs inside.

### Other ways of looking

- **Ride a kinesin** (toolbar): a first-person trip along a microtubule from the
  centrosome to the cell edge, at the motor's real speed. Escape ends it.
- **Microscope** (toolbar): the cell as a fluorescence image. Switch stains on and off
  (DAPI, anti-tubulin, phalloidin, MitoTracker and others), and turn on the confocal
  section to see one thin slice at a time.
- **Views** (the name in the title bar is a menu):
  - *Real cell (electron microscopy):* one hepatocyte from a mouse liver, built from a
    published FIB-SEM volume: its true outline, its two nuclei and its 1,611
    mitochondria, with the electron micrographs themselves as a section you can move
    through the cell. It shows what the drawn model simplifies.
  - *Cell cycle control:* the cycle as a ring that a cell travels round, with a gate at
    each of the three transitions. Remove mitogens, damage the DNA, leave a chromosome
    unattached, or take away Rb or p53, and see where the cell stops and why.
  - *Chromosome packing:* how two metres of DNA fit in a nucleus, level by level, from
    the double helix through a real nucleosome (PDB 1KX5) to a mitotic chromosome, with
    a scale bar. Chromatin can be switched between its open and closed states.
  - *Dividing cell:* mitosis and cytokinesis on a timeline you can play or drag, with
    what microtubules and actin are doing at each stage. The spindle's three classes of
    microtubule are colour-coded, and specks ride the poleward flux. Three switches break
    it: inhibit kinesin-5 (one aster), leave a kinetochore unattached (the checkpoint
    holds the cell in metaphase), or let cytokinesis fail (a binucleate cell).
  - *Liver lobule:* thousands of hepatocytes between the portal triads and the central
    vein, coloured by any of ten functions that differ along that route.
  - *Powers of ten:* one continuous zoom from the whole cell to the nucleotide held by
    β-tubulin, with a scale bar. The last stretch is a real structure (PDB 6DPU).

Three switches can be added to the address:

| Address ends in | What it does |
| --- | --- |
| `?slots` | Shows every position a reaction marker can take in an interior view. |
| `?stats` | Shows frame rate, draw calls and triangle count. |
| `?quality=low` | Starts without shadows and ambient occlusion, at lower resolution, and stays that way. For a slow machine. |

## The tutor

The "Ask" tab is off until you give it an Anthropic API key:

```sh
cp .env.example .env.local   # then put your key after ANTHROPIC_API_KEY=
npm run dev
```

- **Where the key lives.** In `.env.local`, which git ignores. It is read by the dev
  server (`server/askPlugin.ts`) and never sent to the browser. The route refuses
  requests that do not come from the atlas's own pages.
- **What is sent.** Your question, the conversation so far, what you are looking at
  (ids only), and the atlas's data: about 50,000 tokens of it, the same every time.
- **What it costs.** With the default model (`claude-opus-5-5`, $4 per million input
  tokens) the first question of a session costs roughly 25 cents, because the whole
  atlas is read; it is then cached for five minutes at a tenth of the price, so
  follow-up questions cost a cent or two each. Set `ATLAS_TUTOR_MODEL` in `.env.local`
  to use a cheaper model. These figures are estimates; each answer shows its token counts.
- **How far to trust it.** It is told to answer from the atlas, to mark anything else
  "Beyond the atlas", and never to invent database identifiers. But most of the atlas is
  itself unverified, and the model can be wrong. Citations to unverified entries have a
  dotted outline.
- **Where it works.** Under `npm run dev` and `npm run preview`. The static site in
  `/dist` has no server, so the tab reports that the tutor is unavailable.

## How the project is laid out

```
data/                      All the biology. Nothing biological is written in components.
  organelles.json          Organelles, their descriptions and their sub-compartments
  pathways.json            Pathways and the order of their steps
  reactions/<pathway>.json One file per pathway
  perturbations.json       Toxins, drugs and inherited diseases, and what follows from each
  states.json              How the fed and fasted states change pathways and steps
  journeys.json            Guided journeys
  labs/cytoskeleton.json   The cytoskeleton lab: drugs, regulators, motors, model constants
  course.json              Lectures: objectives, answers, links into the atlas, questions
  cellcycle.json           The cell cycle view: phases, gates, conditions, outcomes
  chromatin.json           The chromosome packing view: levels, what holds each, chromatin states
  mitosis.json             Stages of cell division
  lobule.json              The liver lobule and its zoned functions
  scales.json              Stops of the powers-of-ten zoom
  structures.json          The real protein structures: what each is and what to look for
  structures/<pdb>.json    Their atomic coordinates, generated from Protein Data Bank files
  em.json                  The real hepatocyte: what it is, credits, caveats
  em/                      Its surfaces (meshes.bin), measurements (cell.json) and micrographs
  views.json               View names, kinesin ride facts, fluorescent stains
  review/evidence.json     What the databases returned for each entry, for the review screen
  NEEDS_REVIEW.md          Every missing ID and judgement call, for checking by hand
tools/                     Scripts that turn published data into /data (see tools/README.md)
server/                    Routes on the dev server: the tutor, and saving "verified" flags
src/
  data/                    Schemas (zod), loaders, validation, derived links
  lib/                     Search, the quiz question generator, the tutor's client
  labs/                    The three cytoskeleton models (no rendering)
  state/                   zustand stores: the atlas, study tools, views, quiz
  scene/                   The 3D scene (React Three Fiber)
    cellLayout.ts          Where every organelle sits in the overview
    geometry/              Procedural shapes
    organelles/            Overview organelles
    interiors/             The opened-up view of each organelle
    labs/                  The cytoskeleton experiments, drawn
    reactions/             Reaction markers and the links between compartments
    structures/            Drawing a protein structure from its atoms
    views/                 Kinesin ride, optical section, real cell, cell cycle, chromosome packing,
                           mitosis, lobule, powers of ten
  ui/                      Sidebar, reaction panel, review screen, labels, toolbar, view panels
```

## Data rules

- All biology lives in `/data` as JSON.
- Every reaction, perturbation and journey starts with `"verified": false`. Flip it to
  `true` only after checking the entry by hand.
- Database IDs are never guessed. If you are not certain of an ID, set it to `null` and
  list the reaction in `data/NEEDS_REVIEW.md`.
- The loader rejects malformed data when the app starts, and `npm run validate:data`
  runs the same checks from the command line. An ID that does not look like one from its
  database (for example a UniProt accession that is not in accession format) is an error.

## Adding a reaction

No code changes are needed. The reaction is placed in its organelle, listed in the
sidebar, made searchable and linked into its pathway from the data alone.

**1. Add the reaction to its pathway's file**, `data/reactions/<pathway>.json`:

```json
{
  "id": "phosphoglucomutase",
  "name": "Phosphoglucomutase",
  "pathway": "glycogen-metabolism",
  "organelle": "cytosol",
  "subCompartment": "cytosol",
  "equation": "Glucose 6-phosphate ⇌ glucose 1-phosphate",
  "enzyme": {
    "name": "Phosphoglucomutase-1",
    "gene": "PGM1",
    "uniprotId": null,
    "ecNumber": null
  },
  "substrates": ["Glucose 6-phosphate"],
  "products": ["Glucose 1-phosphate"],
  "cofactors": ["Mg²⁺"],
  "regulators": [],
  "summary": "One paragraph: what the step does and why the cell needs it.",
  "sources": { "reactomeId": null, "rheaId": null, "keggId": null },
  "verified": false
}
```

| Field | Notes |
| --- | --- |
| `id` | Lower-case words joined by hyphens. Must be unique across all reactions. |
| `pathway` | The `id` of a pathway in `data/pathways.json`. |
| `organelle`, `subCompartment` | Must both be declared in `data/organelles.json`. |
| `enzyme.gene`, `uniprotId`, `ecNumber` | `null` if not applicable or not certain. For a multi-subunit enzyme, give one representative subunit and name the others in the optional `enzyme.note`. |
| `substrates`, `products` | Everything in the equation, including cosubstrates such as NAD⁺ and ATP. These drive the animation. |
| `cofactors` | Bound groups and metal ions that are not consumed. |
| `regulators` | A list of `{ "name": ..., "effect": "activator" }` or `"inhibitor"`. |
| `sources` | All three keys must be present; each is an ID or `null`. Formats: `R-HSA-70975`, `RHEA:16845`, `R00351`. |
| `transport` | Optional, for transporters: `{ "from": { "organelle", "subCompartment" }, "to": { ... } }`. |
| `verified` | Always `false` for a new entry. |

**2. Add its `id` to the pathway's `steps`** in `data/pathways.json`, at the position
where it occurs. The order of `steps` sets the step numbers, the order of lists, the
previous and next buttons, and the links between organelles.

**3. Look up the IDs**, and leave any you cannot confirm as `null`:

- UniProt accession and EC number: the reviewed human entry for the gene at
  [uniprot.org](https://www.uniprot.org).
- Rhea: the reaction listed under "Catalytic activity" in that UniProt entry.
- KEGG: a reaction whose definition matches and which KEGG links to the same EC number.
- Reactome: a human reaction whose name matches the step.

Add a line to `data/NEEDS_REVIEW.md` for each `null` and for any judgement call.

**4. Check the data:**

```sh
npm run validate:data
```

**5. Look at it.** Run `npm run dev`, click the organelle, and the reaction is there.

### Adding a pathway

Create `data/reactions/<pathway-id>.json` containing a list of reactions, and add an
entry to `data/pathways.json` with `id`, `name`, `description`, `cyclic` and `steps`.
Set `cyclic` to `true` if the last step leads back to the first. To give the pathway
its own colour, add it to `pathwayPalette` in `src/scene/palette.ts`; without one its
markers are white.

### Adding a sub-compartment, or changing where markers sit

Each interior view offers a list of positions ("slots") for every sub-compartment. The
reactions of a sub-compartment are spread along its slots in pathway order.

1. Declare the sub-compartment under its organelle in `data/organelles.json`.
2. Add a list of slots for it, under the same id, to the `slots` object in the
   organelle's interior view, `src/scene/interiors/<Organelle>Interior.tsx`. (The
   mitochondrion's are in `anchorSlots` in `src/scene/geometry/mitochondrion.ts`.)
3. Open the app with `?slots` to see every slot while you adjust them.

If a reaction names a sub-compartment that has no slots, it is still shown, borrowing
another sub-compartment's slots, and a warning is printed in the browser console.

### Adding a toxin, drug or disease

Append an entry to `data/perturbations.json`:

```json
{
  "id": "antimycin",
  "name": "Antimycin A",
  "kind": "toxin",
  "targets": [{ "reactionId": "complex-iii", "effect": "blocks" }],
  "mechanism": "One or two sentences on what it binds and does.",
  "cascade": [
    { "reactionId": "complex-iii", "text": "What happens here first." },
    { "organelle": "cytosol", "text": "A consequence somewhere with no matching reaction." }
  ],
  "accumulates": ["Ubiquinol"],
  "depleted": ["ATP"],
  "verified": false
}
```

`kind` is `toxin`, `drug` or `disease`; a disease also takes `gene`, `inheritance` and
`omimId` (a number, or `null` if you have not looked it up). `effect` is `blocks` or
`disrupts`. Each cascade step names a `reactionId` or an `organelle`. Optional:
`note`, and `cellEffects`, a list from `swelling`, `microtubules-lost`,
`glycogen-overload` and `lipid-overload`. It appears under "Break it", in the panel of
each reaction it targets, and in the quiz.

### Adding a journey, a stain or a zoned function

- **Journey:** append to `data/journeys.json` an entry with `id`, `name`, `description`,
  `verified: false` and `stops`, each a `reactionId` or an `organelle` plus `text`.
- **Fed/fasted effect:** add a line to `pathways` or `reactions` in `data/states.json`
  with `fed`, `fasted` (`up`, `down` or `same`) and `why`. A reaction's own line overrides
  its pathway's.
- **Stain:** append to `stains` in `data/views.json`. `targets` are organelle ids, or
  `organelle:part` for the parts that are named in the scene (`cytoskeleton:microtubules`,
  `cytoskeleton:actin`, `plasma-membrane:microvilli`, `plasma-membrane:shell`).
- **Zoned function:** append to `functions` in `data/lobule.json` with a `profile` of
  `periportal`, `pericentral` or `pericentral-rim`.

All of these are checked by `npm run validate:data` and when the app starts.

### Adding a lecture

Append an entry to `lectures` in `data/course.json`: `id` (`lecture-14`), `name`,
`number`, `summary`, `objectives`, `questions` and `verified: false`. Each objective has
an `id`, the objective as `text`, a short `answer`, and `see`, a list of places in the
atlas such as `{ "kind": "reaction", "id": "apc-c" }`; `kind` is `reaction`,
`perturbation`, `journey`, `organelle`, `view` or `structure`. Each question has a
`prompt`, four `options`, the index of the right one as `answer`, an `explanation`, and
the `objective` it practises. Write these in your own words: lecture slides belong to
whoever made them, and the `lectures/` folder that holds them is kept out of git.

### Adding a protein structure

1. Download the entry's mmCIF file from the Protein Data Bank into its own folder:
   `raw/7XYZ/7XYZ.cif.gz` (from `https://files.rcsb.org/download/7XYZ.cif.gz`).
2. Add the identifier to `IDS` in `tools/build_structures.py` and run it (it needs Python
   with numpy, and fetches the entry's title and citation from the RCSB):
   `python3 tools/build_structures.py tools raw data/structures`. Run it over a folder
   holding every structure in `IDS`, since it rewrites them all.
3. Describe it in `data/structures.json`: `name`, `summary`, `lookFor`, how its chains
   are grouped and coloured, which ligands to label, and `verified: false`. Every chain
   in the file must belong to a group. It appears in the cytoskeleton lab's "Real
   structures" tab unless `shownIn` says otherwise.

DNA and RNA chains are handled too: their backbone is traced through the phosphorus atoms.

PDB coordinates are in the public domain (CC0). Cite the entry and its paper, which the
app shows beside each structure.

### Verifying an entry

Press **Review** in the toolbar (it shows how many entries are still to check). The
review screen takes the sidebar's place and lists every entry that carries a `verified`
flag: reactions, toxins and diseases, journeys, protein structures and the real cell.
Opening an entry shows:

- **What the atlas says**, claim by claim, with a link to the source for each.
- **What the databases say**: the UniProt, Rhea, KEGG and Reactome records the entry
  cites, in the databases' own words, and automatic comparisons (does the gene symbol
  match, is the EC number the one UniProt gives, is the Rhea reaction listed for that
  protein, and so on). An entry with a comparison that disagrees is flagged.
- **What was left empty**, with a search link for each missing identifier.
- **The notes** written about it in `data/NEEDS_REVIEW.md`.

If something is wrong, edit the file the card names; the page reloads when you save.
When you are satisfied, press "I have checked this: mark verified". That changes the one
word `false` to `true` in the data file, through a route on the dev server, so it works
only under `npm run dev`. Nothing is ever marked automatically: the comparisons show
whether identifiers agree with the databases, not whether the explanations are right.

The databases' side is a snapshot in `data/review/evidence.json`. Refresh it after
changing identifiers with `python3 tools/fetch_review_evidence.py data`.

## How links between compartments work

Links are not stored; they are derived from the data in `src/data/links.ts`:

- two consecutive steps of a pathway that are in different organelles are linked, and
  for a cyclic pathway the last step is also linked back to the first;
- a transporter whose `transport` field names a compartment in another organelle is
  linked to that organelle, if a neighbouring step does not already make the connection.

So to make a pathway cross a membrane, put its steps in the right order and give each
its true location. If a step should not lead on to the next, it belongs in a pathway of
its own.

## Data from other people

- **Protein structures:** Protein Data Bank entries 6DPU, 3J8Y, 6T1Y, 7TPT, 1JFF and 1KX5
  (public domain). Each is shown with its title and paper.
- **The real hepatocyte:** OpenOrganelle dataset
  [jrc_mus-liver](https://openorganelle.janelia.org/datasets/jrc_mus-liver), HHMI Janelia,
  licensed CC BY 4.0. Micrographs: doi:10.25378/janelia.16913047. Segmentations:
  doi:10.25378/janelia.20133356. OpenOrganelle itself: Heinrich et al., Nature 2021.
  The surfaces and micrograph slices in `data/em` are derived from it and carry the same
  licence; if you share this project, keep that credit with it.

## Performance

The repeated organelles and all particles are instanced, and their drifting motion is
computed on the graphics card. If the frame rate stays below 24 frames a second for five
seconds, the app switches off shadows and ambient occlusion and lowers the resolution;
the toolbar then shows "Performance mode", which can be clicked to switch them back on.

## What is simplified

- **Density.** A real hepatocyte has 1,000–2,000 mitochondria filling about a sixth of
  its volume; the model has about 240, so that the rest can be seen and clicked.
- **Scale.** The cell, nucleus and membrane-bound organelles are to scale with each
  other. Ribosomes, filaments, nuclear pores and the lumens of the ER are enlarged
  several-fold, because at true scale they would be invisible.
- **Interiors are diagrams.** They show what is where, not molecular structure.
  Reaction markers are placed by sub-compartment, not at the enzyme's exact position.
- **The cytoskeleton** is drawn as microtubules radiating from the centrosome. In real
  hepatocytes many microtubules are organised from elsewhere.
- **Motion** in the overview is illustrative.
- **The cytoskeleton lab** runs simple stochastic models whose constants were tuned by
  eye; they show the right behaviour, not the right numbers. Motors are slowed fifty-fold.
- **Microscope mode** lights up surfaces, since the model has no volumes: a confocal
  section through a mitochondrion shows a ring rather than a filled shape.
- **Cell cycle control** follows the textbook rules for three gates and four inputs. M
  phase is drawn wider than its true share of the cycle, and real cells have more inputs.
- **Chromosome packing** draws only the nucleosome from real coordinates. The 30 nm
  fibre, the loops and the chromosome are the textbook scheme; chromatin in a living
  nucleus is folded less regularly, and the 30 nm fibre in particular is disputed.
- **The dividing cell** has 12 chromosomes rather than 46 and its timing is compressed. Anaphase A
  and B are shown happening together, and the speed of the flux specks is not to scale.
- **The lobule** is a tidy hexagon three cells deep with qualitative gradients.
- **Powers of ten** shows four tubulins from a real structure (in which β-tubulin holds
  the GTP analogue GMPCPP); the rest of the microtubule is spheres, and everything else
  simple shapes.
- **The real cell** is from a mouse, its organelle outlines were drawn by a neural
  network, and its own boundary was computed for this atlas. Only the cell surface,
  nuclei, mitochondria, coarse ER and the neighbouring sinusoid have surfaces. The view
  lists these limits itself.
- **Real structures** are single snapshots at 3 to 5 Å, without hydrogens or water, and
  mostly from cow, pig and rabbit proteins.

See `data/NEEDS_REVIEW.md` for the simplifications made in the data.
