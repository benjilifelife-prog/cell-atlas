# Cell Atlas

An interactive 3D atlas of a human liver cell (hepatocyte) and 100 of the reactions that
keep it alive. Click an organelle to fly inside it, see which reactions happen in which
compartment, and open any reaction for its equation, enzyme, regulators and a short
explanation.

It is an educational visualisation, not a physical simulation. Everything is drawn with
procedural geometry; nothing is downloaded at run time and there is no backend.

## Run it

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
- **Toolbar.** Switch motion and labels on and off.

Three switches can be added to the address:

| Address ends in | What it does |
| --- | --- |
| `?slots` | Shows every position a reaction marker can take in an interior view. |
| `?stats` | Shows frame rate, draw calls and triangle count. |
| `?quality=low` | Starts without shadows and ambient occlusion, at lower resolution, and stays that way. For a slow machine. |

## How the project is laid out

```
data/                      All the biology. Nothing biological is written in components.
  organelles.json          Organelles, their descriptions and their sub-compartments
  pathways.json            Pathways and the order of their steps
  reactions/<pathway>.json One file per pathway
  NEEDS_REVIEW.md          Every missing ID and judgement call, for checking by hand
src/
  data/                    Schema (zod), loader, validation, derived links
  lib/search.ts            Search and filtering
  state/                   One zustand store: what is focused, selected, filtered
  scene/                   The 3D scene (React Three Fiber)
    cellLayout.ts          Where every organelle sits in the overview
    geometry/              Procedural shapes
    organelles/            Overview organelles
    interiors/             The opened-up view of each organelle
    reactions/             Reaction markers and the links between compartments
  ui/                      Sidebar, reaction panel, labels, toolbar
```

## Data rules

- All biology lives in `/data` as JSON.
- Every reaction starts with `"verified": false`. Flip it to `true` only after checking
  the entry by hand.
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

### Verifying an entry

Check the equation, enzyme, IDs, cofactors, regulators and summary against a source you
trust, correct anything that is wrong, set `"verified": true`, and remove the reaction's
lines from `data/NEEDS_REVIEW.md`. The reaction panel then shows "Verified".

## How links between compartments work

Links are not stored; they are derived from the data in `src/data/links.ts`:

- two consecutive steps of a pathway that are in different organelles are linked, and
  for a cyclic pathway the last step is also linked back to the first;
- a transporter whose `transport` field names a compartment in another organelle is
  linked to that organelle, if a neighbouring step does not already make the connection.

So to make a pathway cross a membrane, put its steps in the right order and give each
its true location. If a step should not lead on to the next, it belongs in a pathway of
its own.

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
- **Motion** is illustrative. Nothing is simulated.

See `data/NEEDS_REVIEW.md` for the simplifications made in the data.
