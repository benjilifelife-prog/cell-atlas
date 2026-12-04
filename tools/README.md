# Tools

Scripts that turn published data into the files under `/data`. They are not part of the
app and are only needed to regenerate or extend that data. All of them read data only;
nothing they download is executed.

## `build_structures.py`: protein structures

Turns Protein Data Bank entries into `data/structures/<id>.json`. See "Adding a protein
structure" in the main README. Needs Python 3 with `numpy`. Chains of DNA or RNA are traced
through their phosphorus atoms and marked `nucleic`.

## `fetch_review_evidence.py`: the databases' side of the review screen

Fetches the UniProt, Rhea, KEGG and Reactome records that the reactions cite, and the
diseases UniProt lists for each disease gene, and writes `data/review/evidence.json` with
automatic comparisons against the atlas. Needs Python 3 and `curl`, no packages:

```sh
python3 tools/fetch_review_evidence.py data
```

It prints every comparison that disagrees. It never changes a `verified` flag.

## `em/`: the real hepatocyte

Builds `data/em/` from the OpenOrganelle dataset `jrc_mus-liver` (mouse liver, FIB-SEM,
CC BY 4.0). Needs Python 3 with `numpy`, `scipy`, `scikit-image`, `numcodecs`, `pillow`
and `pyfqmr`, plus `curl`. The three steps share a cache folder for what they download
(about 450 MB) and a work folder for intermediate results:

```sh
python tools/em/segment_cell.py   tools/em cache work            # find one whole cell
python tools/em/em_stats.py       tools/em cache work            # measure it, crop the volumes to it
python tools/em/build_em_cell.py  tools/em cache work data/em    # surfaces, micrographs, cell.json
```

- `n5.py` and `zarr_em.py` read the segmentations and the micrographs from the public
  bucket `s3://janelia-cosem-datasets` over HTTPS.
- `segment_cell.py` works in a 48 µm box at 128 nm voxels. It separates cells by a
  watershed on the distance from the published plasma membrane and extracellular-space
  segmentations, seeded from the nuclei, and merges two nuclei into one cell when the
  wall between them is mostly not membrane. The box centre and the nucleus to start from
  are constants at the top of the file; change them to pick another cell.
- `em_stats.py` removes thin tails from the cell's mask and counts the mitochondria that
  lie mostly inside it.
- `build_em_cell.py` makes smoothed, simplified surfaces (positions as 16-bit integers in
  units of 2 nm, normals as 8-bit, 16-bit indices), saves one micrograph per micrometre
  at 64 nm a pixel, and writes the measurements.
