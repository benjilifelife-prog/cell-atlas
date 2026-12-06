# Needs review

Every reaction ships with `verified: false`. Flip it to `true` in the reaction's JSON once
you have checked the entry by hand.

## How the data was produced

- **Database IDs** (UniProt, EC, Rhea, KEGG, Reactome) were looked up against the public
  databases on 2026-12-02, not written from memory:
  - UniProt accession and EC number come from the reviewed human UniProt entry for the gene.
  - A Rhea ID is used only if it is listed in that UniProt entry's catalytic activity. The
    two exceptions are the pyruvate and α-ketoglutarate dehydrogenase complexes, whose
    overall reactions were found by searching Rhea for the complex's EC number.
  - A KEGG reaction is used only if its definition matches and KEGG links it to the same EC number.
  - A Reactome ID is used only if the human reaction's name matches the step shown here.
  An ID that could not be confirmed this way is `null` and listed below.
- **Everything else** (equations, cofactors, regulators, summaries, enzyme notes, and the
  organelle descriptions) was written from general biochemistry knowledge and has not been
  checked against a source. Treat it as a draft.

## Conventions to confirm

- `substrates` and `products` list everything that appears in the equation, including
  cosubstrates such as NAD⁺, CoA-SH and pumped protons, so the animation shows the whole
  reaction. `cofactors` lists only bound groups and metal ions that are not consumed
  (heme, Fe-S clusters, FAD, TPP, Mg²⁺).
- For a multi-subunit enzyme, `enzyme.gene` and `enzyme.uniprotId` hold one representative
  subunit and `enzyme.note` names the others.
- Rhea IDs refer to the undirected master reaction, so some are written in the opposite
  direction in Rhea from the direction shown here. Reactome IDs were chosen to match the
  direction shown.
- Where the liver has its own isoform, that one is listed (GCK, PFKL, ALDOB, PKLR, CPT1A,
  GYS2, PYGL, SLC25A13, SUCLG2). Otherwise the common isoform is listed (PGK1, PGAM1, ENO1).
- `regulators` mixes physiological regulators with toxins and drugs that are used to
  study or treat the step (rotenone, cyanide, statins, bortezomib and so on).
- Several entries are processes rather than single chemical reactions (the helicase, the
  spliceosome, the translocon, the chaperone, the motor and the GTPase switches). Their
  equations are descriptive, and where a Rhea ID is given it is for the ATP or GTP
  hydrolysis that drives the process.
- A transporter has a `transport` field naming the two compartments it connects.
  Transporters of the plasma membrane have none, because the outside of the cell is not
  a compartment in this data.

## Missing IDs

54 of the 100 reactions have at least one `null`. Where no note is given, the
reason is simply that the lookup returned nothing: UniProt lists no Rhea reaction or EC
number for the protein (typical for transporters and non-enzymatic factors), KEGG has no
matching reaction, or the Reactome search did not return a matching human reaction.

| Reaction | Null fields | Note |
| --- | --- | --- |
| `acid-alpha-glucosidase` | Rhea, KEGG | UniProt lists no Rhea ID; KEGG reactions for EC 3.2.1.20 are for maltose and sucrose, not glycogen. |
| `acyl-coa-dehydrogenase` | Reactome |  |
| `adipose-triglyceride-lipase` | Reactome |  |
| `adp-atp-translocase` | EC, KEGG | Transporters have no EC number, and KEGG has no reaction for the exchange. |
| `akt` | KEGG |  |
| `aldolase` | Reactome | Reactome search returned only the reverse (gluconeogenic) reaction, R-HSA-71495. |
| `alpha-ketoglutarate-dehydrogenase` | Reactome | Reactome models the complex as separate steps (for example R-HSA-71401 and R-HSA-9853512); no single entry for the overall reaction. |
| `aspartate-glutamate-carrier` | EC, KEGG |  |
| `atp-synthase` | Reactome, KEGG | Reactome splits ATP synthesis into steps (for example R-HSA-164840). KEGG has only generic ATP hydrolysis (R00086), which was not used. |
| `bile-salt-export-pump` | KEGG |  |
| `bip-chaperone` | Reactome, KEGG |  |
| `catalase` | Reactome | Reactome search did not return the human catalase reaction. |
| `cathepsin-d` | Reactome, Rhea, KEGG | Proteases have no Rhea or KEGG reaction; no general Reactome entry was found. |
| `citrate-carrier` | EC, KEGG |  |
| `copii-vesicle-budding` | Reactome, KEGG |  |
| `d-bifunctional-protein` | Reactome, Rhea, KEGG | Two consecutive reactions shown as one. Step IDs: hydration RHEA:26526, KEGG R09698, R-HSA-390252; dehydrogenation RHEA:32711, R-HSA-390251. |
| `dna-ligase` | Rhea |  |
| `dna-polymerase-epsilon` | Reactome, KEGG | KEGG has one reaction per nucleotide (R00375 to R00378) rather than a general one. No specific Reactome entry was found. |
| `dna-primase` | Rhea, KEGG |  |
| `e3-ubiquitin-ligase` | Reactome, Rhea, KEGG | Reactome entries for CHIP are all for one specific substrate (for example R-HSA-2187368, SMAD3). |
| `enolase` | Reactome |  |
| `enoyl-coa-hydratase` | Reactome | Reactome has chain-length-specific entries only (for example R-HSA-77314 for crotonoyl-CoA). |
| `fatty-acid-synthase` | Rhea | UniProt lists Rhea IDs for the seven partial reactions but none for the overall synthesis of palmitate. |
| `glcnac-1-phosphotransferase` | Reactome |  |
| `glucokinase` | Reactome | Reactome search returned only the disease entry "Defective GCK does not phosphorylate Glc". |
| `glucose-6-phosphate-isomerase` | Reactome |  |
| `glucose-transporter-2` | EC, KEGG |  |
| `glyceraldehyde-3-phosphate-dehydrogenase` | Reactome | Reactome search returned only the reverse (gluconeogenic) reaction, R-HSA-70482. |
| `glycogen-branching-enzyme` | Rhea |  |
| `hydroxyacyl-coa-dehydrogenase` | Reactome |  |
| `ketoacyl-coa-thiolase` | Reactome | Reactome search returned only the reverse (condensation) reaction, R-HSA-8874745. |
| `kinesin-1` | EC, Reactome, Rhea, KEGG |  |
| `malate-ketoglutarate-carrier` | EC, KEGG |  |
| `ornithine-citrulline-carrier` | EC, KEGG |  |
| `pdk1` | KEGG |  |
| `peptidyl-transferase` | gene, Rhea, KEGG | The catalyst is ribosomal RNA, so there is no gene or UniProt accession. EC 2.3.2.12 was confirmed in KEGG. |
| `pi3-kinase` | Reactome | Reactome has many context-specific copies of "PI3K phosphorylates PIP2 to PIP3" (for example R-HSA-2316434); none specific to insulin signalling was identified. |
| `proteasome` | Reactome, Rhea, KEGG | Reactome entries are all for one specific substrate. Proteases have no Rhea or KEGG reaction. |
| `protein-disulfide-isomerase` | Reactome, Rhea, KEGG |  |
| `pyruvate-dehydrogenase` | Reactome | Reactome models the complex as separate steps (R-HSA-9861734, R-HSA-9861667); no single entry for the overall reaction. |
| `rab5-gtpase` | Reactome, KEGG |  |
| `replicative-helicase` | KEGG |  |
| `rna-polymerase-i` | KEGG | KEGG has one reaction per nucleotide rather than a general one. |
| `rna-polymerase-ii` | KEGG | KEGG has one reaction per nucleotide rather than a general one. |
| `sec61-translocon` | EC, Reactome, Rhea, KEGG |  |
| `sialyltransferase` | KEGG | KEGG has several substrate-specific reactions for EC 2.4.3.1 (for example R04532, R05990) and no general one. |
| `sodium-potassium-atpase` | KEGG | KEGG has no reaction for EC 7.2.2.13. |
| `spliceosome` | EC, Rhea, KEGG | Catalysed by RNA within a very large complex: no EC number, Rhea or KEGG reaction. |
| `squalene-synthase` | Reactome | Reactome models this as two steps (R-HSA-191405 and R-HSA-191402). |
| `translation-initiation` | KEGG |  |
| `translation-termination` | EC, Rhea, KEGG |  |
| `translocation` | KEGG |  |
| `ubiquitin-activating-enzyme` | Reactome, Rhea, KEGG | Reactome models this as two steps (R-HSA-8852134 adenylation, R-HSA-8852133 thioester formation). UniProt lists no Rhea ID. |
| `v-atpase` | Reactome, KEGG | Reactome search returned only the phagosome reaction (R-HSA-1222516). KEGG has only generic ATP hydrolysis. |

## Judgement calls to check

### Energy metabolism

| Reaction | What to check |
| --- | --- |
| `isocitrate-dehydrogenase` | IDH3A chosen to represent the α/β/γ enzyme. |
| `alpha-ketoglutarate-dehydrogenase`, `pyruvate-dehydrogenase` | E1 subunit chosen to represent each complex. `ecNumber` is that of the overall reaction (1.2.1.105 and 1.2.1.104), although the E1 subunits themselves are EC 1.2.4.2 and 1.2.4.1. |
| `succinyl-coa-synthetase` | The GDP-forming enzyme (SUCLG2) is shown because it predominates in liver. |
| `succinate-dehydrogenase` | Placed on the inner membrane and listed under the TCA cycle only. |
| `complex-i`, `complex-iii`, `complex-iv`, `atp-synthase` | Representative subunits NDUFV1, UQCRFS1, MT-CO1 and ATP5F1B. The ATP synthase equation uses 8 H⁺ per 3 ATP (eight-subunit c-ring); Rhea writes a generic proton count. |
| `adp-atp-translocase` | SLC25A5 (ANT2) is listed as the liver isoform. Placed last in the electron-transport pathway so that it links the matrix to the cytosol. |
| `adipose-triglyceride-lipase` | Placed as the first step of fatty acid oxidation, on the lipid droplet. The steps between it and CPT1 (the other lipases, acyl-CoA synthetase) are not in the list, nor is the carnitine–acylcarnitine translocase between CPT1 and CPT2. |
| `acyl-coa-dehydrogenase`, `enoyl-coa-hydratase`, `hydroxyacyl-coa-dehydrogenase`, `ketoacyl-coa-thiolase` | The soluble matrix enzymes are listed, with MCAD representing the acyl-CoA dehydrogenase family. Long-chain substrates are handled by the membrane-bound trifunctional protein instead. Equations are written for a generic chain length. |
| `glucose-6-phosphatase` | Placed in the smooth ER lumen (active site faces the lumen; the protein is in the membrane). |
| `malate-aspartate-shuttle` pathway | Has four steps here. The loop also needs MDH2 (listed under the TCA cycle) and cytosolic GOT1 (not in the list). |
| `glycogen-branching-enzyme` | The equation is descriptive rather than balanced. |

### Information flow and protein handling

| Reaction | What to check |
| --- | --- |
| `replicative-helicase` | MCM2 represents the six-subunit ring. |
| `dna-polymerase-epsilon` | Only the leading-strand polymerase is in the list; polymerase δ is mentioned in the note. |
| `rna-polymerase-i` | Placed in the fibrillar centre. Transcription is usually described as happening at the border between the fibrillar centre and the dense fibrillar component. |
| `spliceosome` | PRPF8 chosen as the representative protein of an RNA-catalysed reaction. The Reactome ID is for the second catalytic step only. |
| `aminoacyl-trna-synthetase` | The alanine enzyme stands for all twenty. |
| `translation-initiation`, `translocation`, `translation-termination` | Placed on the small subunit, large subunit and small subunit respectively, by where the factor mainly acts. |
| `sec61-translocon`, `oligosaccharyltransferase` | Both placed in the rough ER membrane. |
| `copii-vesicle-budding`, `kinesin-1`, `rab5-gtpase` | Each stands for a trafficking step and is placed on the transport vesicle, the cytoskeleton and the endosome respectively. They are listed in the secretory pathway, although Rab5 belongs to the endocytic route. |
| `e3-ubiquitin-ligase` | CHIP (STUB1) is one example among several hundred E3 ligases. No E2 enzyme is listed. |
| `proteasome` | PSMB5 represents the complex. |

### Degradation, membrane and signalling

| Reaction | What to check |
| --- | --- |
| `v-atpase` | UniProt gives the V-ATPase the same Rhea ID and EC number as the mitochondrial ATP synthase (RHEA:57720, EC 7.1.2.2). |
| `cathepsin-d`, `acid-alpha-glucosidase` | Equations are generic (protein to peptides; glycogen shortened by one glucose). |
| `acyl-coa-oxidase`, `peroxisomal-thiolase` | The Reactome IDs are for one example substrate (26 carbons). |
| `d-bifunctional-protein` | Two enzymatic steps are shown as one reaction. |
| `bile-salt-export-pump` | The Rhea ID is for taurocholate. `ecNumber` is the incomplete 7.6.2.- that UniProt gives. |
| `translocation` | `ecNumber` is the incomplete 3.6.5.- that UniProt gives. |
| `insulin-receptor`, `pdk1`, `akt` | The Rhea IDs are the generic protein tyrosine, threonine and serine phosphorylation reactions. |
| `akt` | AKT2 is listed as the main liver isoform; the substrate shown is GSK3β. |
| Centrosome | No reaction in the list; its interior view is anatomy only. |

## Added after the first 100: cytoskeleton dynamics

Five reactions in `reactions/cytoskeleton-dynamics.json`. UniProt accessions, EC numbers
and Rhea IDs were looked up in UniProt; everything else is `null`.

| Reaction | Missing | What to check |
| --- | --- | --- |
| `tubulin-gtp-hydrolysis` | Reactome, KEGG | UniProt assigns the GTPase activity (RHEA:19669, EC 3.6.5.-) to α-tubulin, because α-tubulin supplies the catalytic residue for the GTP held by β-tubulin of the dimer below. TUBA1B is listed; the note names TUBB. |
| `dynein` | EC, Reactome, Rhea, KEGG | UniProt gives no EC number or Rhea reaction for DYNC1H1. Reactome has dynein reactions for specific cargoes only. |
| `actin-atp-hydrolysis` | Reactome, KEGG | RHEA:13065 is the generic ATP hydrolysis reaction; EC 3.6.4.- is incomplete, as UniProt gives it. |
| `arp23-branch-nucleation` | EC, Reactome, Rhea, KEGG | Not an enzyme-catalysed reaction; the equation is descriptive. ACTR3 represents the seven-subunit complex. Reactome R-HSA-3928595 ("N-WASP binds ARP2/3 and G-actin") is close but is the activation step, so it was not used. |
| `myosin-v` | EC, Reactome, Rhea, KEGG | MYO5B chosen as the hepatocyte-relevant isoform. Most single-molecule stepping work was done on myosin Va. |

### The cytoskeleton lab (`labs/cytoskeleton.json`)

- The rate constants under each `model` key are **not measurements**. They were tuned so
  that the simulations show the textbook behaviour at a speed that can be watched.
- Check the qualitative claims: what each drug binds and does, the 70° Arp2/3 branch
  angle, step sizes (kinesin-1 8 nm; myosin V 36 nm; dynein 8 nm and multiples), and the
  four-stage descriptions of each motor's cycle, which are simplified.
- `maxStepsPerSecond` and `km` for each motor are round textbook-scale figures.
- Dynein's step sizes are drawn with equal probability; real dynein takes mostly 8 nm steps.

## Study material: toxins, diseases, metabolic states, journeys

`perturbations.json`, `states.json` and `journeys.json` were written from general
knowledge, not copied from a database. Every perturbation and journey carries
`"verified": false`. Treat all of it as needing review.

### `perturbations.json` (12 toxins and drugs, 30 inherited diseases)

- **OMIM numbers** were taken from the "Involvement in disease" section of each gene's
  reviewed human UniProt entry. Where UniProt lists several diseases for a gene, one was
  chosen: `pompe` uses the infantile-onset entry (232300), `cpt2-deficiency` the myopathic
  form (255110), `citrin-deficiency` the adult-onset entry (603471), `wolman-disease` the
  Wolman entry (620151) rather than cholesteryl ester storage disease (278000),
  `myo5b-cholestasis` PFIC10 (619868) rather than microvillus inclusion disease (251850),
  `gck-mody` MODY2 (125851).
- **Inheritance** was not looked up for every entry; it is from memory for `gsd-1a`,
  `nlsdm`, `pc-deficiency`, `myo5b-cholestasis`, `mcad-deficiency`, `pdh-deficiency`,
  `gsd-4`, `gsd-0`, `gsd-6`, `pfic2`, `dbp-deficiency` and `acox1-deficiency`.
- **Mechanism, cascade, "builds up" and "runs short"** are textbook-level summaries.
  Cascade steps are attached to the nearest reaction in the atlas, which is sometimes only
  a stand-in: lactate dehydrogenase, fructokinase, the ketone body enzymes, SREBP-2, the
  LDL receptor and the bile salt uptake transporter are mentioned in text but are not
  reactions in the atlas.
- **Targets that are approximations:** `colchicine` and `phalloidin` are attached to
  tubulin GTP hydrolysis and actin ATP hydrolysis with the effect "disrupts", because the
  atlas has no polymerisation reactions. `hereditary-fructose-intolerance` is attached to
  the glycolytic aldolase step, although the harmful substrate is fructose 1-phosphate.
- **Diseases whose main effect is outside the liver** are included because the enzyme is
  in the atlas: G6PD deficiency (red cells), Pompe disease and CPT II deficiency (muscle),
  chylomicron retention disease (intestine), glucokinase diabetes (pancreatic β cells).
- Statements to check in particular: how hepatocytes take up α-amanitin and phalloidin;
  that SAR1A covers ordinary cargo in chylomicron retention disease; the description of
  citrin deficiency; the statin and Wolman-disease accounts of SREBP-2.

### `states.json`

Flux directions ("up", "down", "same") are qualitative and describe the liver. The urea
cycle is marked "same" when fed and "up" when fasted; after a high-protein meal it also
rises. TCA cycle, electron transport and the malate–aspartate shuttle are left unchanged
in both states, which glosses over oxaloacetate being drawn off for gluconeogenesis.

### `journeys.json`

Narration is written for a first-year course. "Burning a glucose" quotes "about thirty
ATP" per glucose. "A secreted protein" names α1-antitrypsin as the example because
albumin, the liver's main export, is not glycosylated and would not use the
glycosylation stops.

## Views: ride, stains, mitosis, lobule, powers of ten

None of these carry database IDs. All of the text is from general knowledge and should
be read through once.

- **`views.json`, ride:** kinesin-1 at 0.8 µm/s with 8 nm steps. The "several hundred
  kilometres an hour" comparison is a rough scaling and could simply be removed.
- **`views.json`, stains:** check what each stain binds, especially the ER-Tracker note
  (a dye coupled to a drug that binds ER potassium channels) and the choice of GM130 and
  PMP70 as Golgi and peroxisome markers. The colours are display choices, not the dyes'
  real emission colours.
- **`mitosis.json`:** stage descriptions are textbook-level. Statements to check: that
  kinetochore microtubules shorten "mostly" at the kinetochore in anaphase A; the roles
  given to kinesin-5 and cortical dynein; RhoA positioning the furrow; and the claim
  about binucleate hepatocytes, which is deliberately unquantified.
- **`lobule.json`:** zonation assignments follow the usual scheme (periportal:
  gluconeogenesis, β-oxidation, urea synthesis, cholesterol synthesis; pericentral:
  glycolysis, lipogenesis, cytochrome P450, bile acid synthesis, glutamine synthetase in
  the last one to three layers). "About a million lobules", "roughly a millimetre" and
  "about half the oxygen" are round figures.
- **`scales.json`:** sizes are standard round figures (hepatocyte 25 µm, microtubule
  25 nm, tubulin monomer 4 nm, ribosome 25 nm, actin filament 7 nm). Check the statement
  that the next dimer's α-tubulin supplies the residue that completes the GTPase site,
  and the "three hepatocytes across a human hair" comparison.
- The dimer and nucleotide at the end of the zoom are now drawn from PDB 6DPU; see
  "Protein structures" below.

## Protein structures

`data/structures/*.json` hold atomic coordinates from the Protein Data Bank, reduced by
`tools/build_structures.py` (heavy atoms only, no water, rotated into a convenient frame,
rounded to 0.1 Å). The PDB identifiers were checked against the RCSB's records, and each
file's title, method, resolution and citation were fetched from the RCSB, not typed.

| PDB | What it is | Things to know |
| --- | --- | --- |
| 6DPU | GMPCPP microtubule, 6 tubulin dimers (pig brain), cryo-EM 3.1 Å | β-tubulin holds GMPCPP, not GTP. The plus-end direction was worked out from where each tubulin holds its nucleotide, and "outside" from the curvature of the three protofilaments. Used in the powers-of-ten zoom (chains K, B, A, H). |
| 3J8Y | Human kinesin-1 motor on tubulin, cryo-EM 5 Å | The nucleotide is deposited as ATP; the title calls the state "ATP analog-bound". At 5 Å, side-chain positions are approximate. |
| 6T1Y | Phalloidin-stabilised F-actin (rabbit muscle), cryo-EM 3.3 Å | Muscle actin, not the cytoplasmic β-actin of the atlas's reaction. Which end is the barbed end is not marked. Colouring chains A, C, E and B, D as the two strands assumes the chains are deposited in order along the filament. |
| 7TPT | Arp2/3 complex at a branch junction (bovine complex, rabbit actin), cryo-EM 3.9 Å | Mother and daughter filaments are not coloured separately. |
| 1JFF | αβ-tubulin with paclitaxel (bovine brain), electron crystallography 3.5 Å | From zinc-induced sheets, in which protofilaments run antiparallel, not from a microtubule. |

The names, summaries and "what to look for" points in `data/structures.json` are my own
text and carry `"verified": false`. Check in particular: that kinesin binds across the
α–β junction within one dimer; that paclitaxel's pocket faces the lumen; that phalloidin
sits where three actin subunits meet; and the description of the kinesin state in 3J8Y.

None of the species is human except kinesin; tubulin and actin are so conserved that this
is the norm for these structures.

## The real hepatocyte (`em.json`, `em/`)

Built from OpenOrganelle dataset jrc_mus-liver. The licence (CC BY 4.0), sample
description, credits and DOIs were read from the dataset's own page and the site's FAQ.

What is published data and what is this atlas's own work:

- **Published:** the micrographs, and the segmentations of nuclei, mitochondria, ER,
  plasma membrane and extracellular space. The segmentations are machine-learning output.
- **Computed here, and not checked by anyone else:** which voxels belong to this one cell
  (a seeded watershed; see `tools/README.md`); the conclusion that it has two nuclei; all
  the measurements in `em/cell.json`; and the "sinusoid" surface, which is the published
  extracellular space with its thin clefts removed.

Things to check:

- **Two nuclei.** The wall between the two nuclei's regions is 23% on membrane, against
  61 to 100% for the cell's other neighbours. Looking through the micrograph slices
  between the two nuclei is the way to confirm there is no membrane there.
- **1,611 mitochondria, 22% of cell volume.** Counted as segmented instances lying mostly
  inside the cell. Touching mitochondria may be merged or split by the segmentation.
- **ER at 13.9% of volume** is at 128 nm voxels and is not shown in the app as a number,
  because thin sheets are over- or under-counted at that size.
- The identifications in the micrograph caption (lipid droplets and lysosomes, glycogen,
  rough ER, sinusoid) are by eye.
- The statement that binucleate hepatocytes arise from failed cytokinesis is general
  knowledge, not something this dataset shows.

## Lecture 13: cell division (added 2026-12-03)

Sixteen reactions, six perturbations, three journeys, the cell cycle view and the course
entry were added from the topics of the lecture. As before, UniProt accessions, EC numbers
and Rhea IDs were looked up, and everything else was written from general knowledge. All
sixteen reactions pass the automatic comparisons on the review screen. None has a KEGG or
Reactome ID.

| Reaction | What to check |
| --- | --- |
| `mitogen-receptor` | The EGF receptor stands for mitogen receptors in general. The claim about liver regrowth after partial removal is general knowledge. |
| `ras-gtpase` | KRAS stands for the three RAS genes. The equation is the switch-off step (GTP hydrolysis), so GTPase-activating proteins are listed as activators and the glycine 12 mutations as inhibitors. |
| `map-kinase` | Raf and MEK are not separate entries. |
| `cyclin-d-cdk4`, `cyclin-e-cdk2`, `cyclin-b-cdk1` | Each is a cyclin–Cdk pair; the Cdk is listed and the cyclin is in the note. The Rhea ID is the generic protein serine phosphorylation. S-Cdk (cyclin A–Cdk2) has no entry of its own. |
| `cdk-activating-kinase` | The Rhea ID is the generic threonine phosphorylation, because CAK phosphorylates a threonine. |
| `cdc25-phosphatase` | CDC25C is listed for the family, and placed in the nucleus although it shuttles to the cytoplasm. |
| `apc-c` | ANAPC11 represents the complex and has no EC number in UniProt. Placed in the nucleus although it acts mainly in mitosis, when there is no nucleus. |
| `separase` | UniProt lists no Rhea reaction. Placed on chromatin. |
| `atm-kinase` | ATR and Chk1 are described in the text but have no entries. |
| `mdm2-ubiquitin-ligase` | UniProt lists no Rhea reaction. |
| `p53-p21-transcription` | A transcription step, not an enzyme reaction; no EC number. |
| `mtorc1` | Added to the insulin signalling pathway as its fifth step and placed on the lysosome membrane. The TSC complex, Rheb and the Rag GTPases are in the text only. |

- **Perturbations:** OMIM numbers for `li-fraumeni` (151623), `retinoblastoma` (180200)
  and `ataxia-telangiectasia` (208900) are ones UniProt lists for the gene. Inheritance is
  from memory for all three. `retinoblastoma` is attached to the G1-Cdk step with the
  effect "disrupts", because Rb is that step's substrate, not an enzyme. The clinical uses
  given for paclitaxel, palbociclib and rapamycin should be checked.
- **`cellcycle.json`:** phase lengths (11, 8, 4 and 1 hours) are typical textbook figures.
  The rules are deliberately simple: for example, loss of p53 leaves the G2/M arrest fully
  intact here, which is truer of the fast route than of holding the arrest for long.
- **`course.json`:** objectives and answers are written in the atlas's own words from the
  lecture's topics. The answer on organelle inheritance (ER around the spindle poles and
  cell edge, Golgi fragmenting, mitochondria fragmenting) and the answer about a broken
  chromosome go a little beyond the slides and should be checked against what was taught.

## Lecture 14: chromosome organization and the mitotic spindle (added 2026-12-03)

Fourteen reactions in two new pathways, four perturbations, three journeys, the chromosome
packing view, additions to the dividing cell view, one more structure and the course entry.
UniProt accessions, EC numbers and Rhea IDs were looked up, and all fourteen reactions pass
the automatic comparisons. None has a KEGG or Reactome ID. Several of these "reactions"
are machines that use ATP to do mechanical work, or switches, so their equations are
descriptions and they have no EC number or Rhea reaction.

| Reaction | What to check |
| --- | --- |
| `histone-acetyltransferase` | p300 stands for the many histone acetyltransferases. The link from acetyl-CoA to metabolism is general knowledge. |
| `h3k9-methyltransferase` | SUV39H1; UniProt gives only the partial EC number 2.1.1.-. The Rhea ID is the di- to trimethyl step. |
| `cohesin`, `condensin` | One SMC subunit is listed for each complex (SMC1A, SMC2); the others are in the note. Neither has an EC number in UniProt. Loop extrusion is described only as "gathering chromatin into loops". |
| `polo-like-kinase-4` | The substrate named (STIL) and the self-destruction of the kinase are general knowledge, not from the lecture. |
| `gamma-tubulin-ring` | Not an enzyme. |
| `ran-gef` | RCC1 has no EC number. The cytosolic enzyme that switches Ran off (RanGAP) is in the text only. |
| `kinesin-13` | KIF2C (MCAK) is listed; the lecture's Klp10A is the fruit fly protein, whose nearest human relative at spindle poles is KIF2A. Placed on microtubules in the cytoskeleton. |
| `katanin` | EC 5.6.1.1 as UniProt gives. |
| `kinesin-5` | KIF11. Monastrol and kinesin-14 are listed as inhibitors; kinesin-14 opposes it, it does not bind it. |
| `aurora-b` | Placed on chromatin (the inner centromere). The Rhea ID is the generic serine phosphorylation. |
| `rhoa-gtpase` | As with Ras, the equation is the switch-off step. Placed on the cytosolic face of the plasma membrane. |
| `rho-kinase` | ROCK1 is listed; ROCK2 does the same job. |
| `myosin-ii` | MYH9 (non-muscle myosin IIA) is listed, on actin filaments in the cytoskeleton. |

- **Perturbations:** OMIM numbers for `cornelia-de-lange` (122470, NIPBL) and
  `myh9-related-disease` (155100) are ones UniProt lists for the gene; inheritance is from
  memory for both. `cornelia-de-lange` is attached to the cohesin step although the gene,
  NIPBL, is cohesin's loader, not a subunit. The clinical statements for vincristine, the
  history of monastrol and the blood-film findings of MYH9-related disease are from
  general knowledge and should be checked.
- **`chromatin.json`:** the sizes (2, 11, 30, 300, 700 and 1,400 nm), 147 base pairs per
  nucleosome and about 50 of linker are the lecture's figures. The packing ratios
  (sevenfold, fortyfold, ten-thousandfold) are standard textbook figures that were not on
  the slides. The 30 nm fibre is drawn as a solenoid of six nucleosomes a turn, which is
  one of two competing models, and its existence in living cells is disputed; the view
  says so. Rings of cohesin on the chromosome are drawn much larger than life.
- **`structures.json`, 1KX5:** the summary says the histones are the frog's and the DNA
  human, as the PDB entry records. "About one and two-thirds left-handed turns" and the
  positions of the histones relative to the DNA's middle are from general knowledge of
  the structure. The stored orientation assumes the middle of each DNA strand lies on
  the dyad axis.
- **`mitosis.json`:** the monopolar spindle is drawn with both sisters of every
  chromosome attached to the one pole; in real cells treated with monastrol some
  chromosomes have only one sister attached. Flux specks move at an arbitrary speed.
- **`course.json`, lecture 14:** written in the atlas's own words from the lecture's
  topics. These go beyond the slides and should be checked against what was taught:
  how to read a Hi-C map and what losing SMC1 does to it (the two class activities); the
  answer to "what happens to nuclear proteins during mitosis"; the answer to "what if
  RhoGEF is not localised"; and the explanation of syndactyly as a disrupted TAD boundary.
  The slide on the centromere describes it as "formed by the kinetochore"; the answer
  here uses the usual definition, that the kinetochore forms on the centromere.

## Two course answers revised from the primary literature (2026-12-06)

- **`13-broken-chromosome`** now says that a fragment without a centromere lags and can
  form a micronucleus, but can also be rescued by a protein-coated DNA tether. Source:
  Warecki, Bast, Tajima and Sullivan, Current Biology 2023,
  [doi:10.1016/j.cub.2022.11.038](https://doi.org/10.1016/j.cub.2022.11.038) (fly
  neuroblasts). The paper proposes, and does not prove, that the tether is what rescues
  the fragment.
- **`14-rhoa`** now says that centralspindlin carries RhoGEF to microtubule plus ends
  and holds it there, and that without a concentrated band the whole cortex contracts
  weakly and cytokinesis fails. Source: Warecki and Tao, Science Signaling 2023,
  [doi:10.1126/scisignal.adh0601](https://doi.org/10.1126/scisignal.adh0601). The
  transport was shown with purified fly proteins on stabilised microtubules; the failed
  divisions were 3 of 23 fly neuroblasts expressing tagged RhoGEF.

Both were written from the papers' text, not their figures, and should be checked
against the papers by hand like everything else.
