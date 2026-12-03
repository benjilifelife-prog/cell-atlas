# Needs review

Every reaction ships with `verified: false`. Flip it to `true` in the reaction's JSON once
you have checked the entry by hand.

## How the data was produced

- **Database IDs** (UniProt, EC, Rhea, KEGG, Reactome) were looked up against the public
  databases on 2026-12-02, not written from memory. An ID is filled in only where the
  database entry matched the reaction as written here; otherwise it is `null` and listed
  below.
- **Everything else** (equations, cofactors, regulators, summaries, enzyme notes) was
  written from general biochemistry knowledge and has not been checked against a source.
  Treat it as a draft.

## Conventions to confirm

- `substrates` and `products` list everything that appears in the equation, including
  cosubstrates such as NAD⁺, CoA-SH and pumped protons, so the animation shows the whole
  reaction. `cofactors` lists only bound groups and metal ions that are not consumed
  (heme, Fe-S clusters, FAD, TPP, Mg²⁺).
- For a multi-subunit enzyme, `enzyme.gene` and `enzyme.uniprotId` hold one representative
  subunit and `enzyme.note` names the others.
- Rhea IDs refer to the undirected master reaction, so a few are written in the opposite
  direction in Rhea from the direction shown here.

## Missing IDs

| Reaction | Field | Why it is null |
| --- | --- | --- |
| `alpha-ketoglutarate-dehydrogenase` | `sources.reactomeId` | Reactome models the complex as separate steps (for example R-HSA-71401 "OGDH dimer decarboxylates 2-OG" and R-HSA-9853512 "DLST transfers succinyl to CoA"). No single entry was found for the overall reaction. |
| `atp-synthase` | `sources.reactomeId` | Reactome splits ATP synthesis into steps (for example R-HSA-164840 "ADP and Pi bind to ATPase"). No single entry was found for the overall reaction. |
| `atp-synthase` | `sources.keggId` | No KEGG reaction specific to EC 7.1.2.2 was found; R00086 is generic ATP hydrolysis and was not used. |

## Representative subunits and other judgement calls

| Reaction | What to check |
| --- | --- |
| `isocitrate-dehydrogenase` | IDH3A chosen to represent the α/β/γ enzyme. |
| `alpha-ketoglutarate-dehydrogenase` | OGDH (E1) chosen to represent the complex. `ecNumber` is 1.2.1.105 for the overall reaction, although OGDH itself is EC 1.2.4.2. |
| `succinyl-coa-synthetase` | The GDP-forming enzyme (SUCLG2) is shown because it predominates in liver. Confirm you want this rather than the ADP-forming SUCLA2 form. |
| `succinate-dehydrogenase` | SDHA chosen to represent the four-subunit complex. Placed on the inner membrane, and listed under the TCA cycle only. |
| `complex-i` | NDUFV1 chosen to represent about 45 subunits. |
| `complex-iii` | UQCRFS1 chosen as representative. Cytochrome b (MT-CYB) is the larger catalytic subunit but has no EC number assigned in UniProt. |
| `complex-iv` | MT-CO1 chosen as representative. |
| `atp-synthase` | ATP5F1B chosen as representative. The equation uses 8 H⁺ per 3 ATP, which assumes the eight-subunit c-ring reported for mammals; Rhea writes the reaction with a different, generic proton count. |
| `malate-dehydrogenase` | The regulator "High NADH/NAD⁺ ratio" is product inhibition, not an allosteric effector. |
| `complex-i`, `complex-iii`, `complex-iv`, `atp-synthase` | Most listed regulators are toxins or drugs used experimentally (rotenone, antimycin A, cyanide, oligomycin), not physiological regulators. |
