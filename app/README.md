# Brain 3D Atlas — Phase 1 (Neurocamp)

Interactive 3D brain anatomy viewer for neurosurgery residents.
Model: Brain Project `brain.glb` (437 structures, Draco) + `manifest.json`.

## Run locally
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/
npm run preview    # serve dist/
# or: python3 -m http.server 8765 --directory dist
```

## Deploy
Copy the whole `dist/` folder to any static host (base is `./`, works under a subpath).
No server-side code. Serve `.wasm` as `application/wasm` and `.glb` as `model/gltf-binary` if possible.

## Features (Phase 1)
- GLTFLoader + DRACOLoader (self-hosted decoder in `public/decoders/draco/`) with progress bar
- OrbitControls (rotate/zoom/pan, touch) + 7 preset views + Reset
- Click structure (Raycaster) -> emissive highlight (whole structure group) + info panel (EN name, category, side, region, TA2 path)
- CSS2D labels: selected structure always; toggle shows 271 core structures
- 3-axis clipping planes (axial/coronal/sagittal) with sliders
- 12 layer categories from manifest: visibility, opacity, isolate
- Search (437 structures) + Fly-to camera animation
- English B&W minimal UI, Courier Prime (self-hosted), responsive mobile layout

## Data mapping note
GLTFLoader sanitizes node names and multi-primitive meshes become Group+children.
Structures are matched to `manifest.json` by glTF extras `bx_id` (walking up parents),
so all 437 structures resolve correctly (563 primitive meshes).

## License
3D model: Z-Anatomy / BodyParts3D via Brain Project (itayinbarr/brainproject), CC BY-SA 4.0.
Attribution is shown in the app footer. Atlas code: Neurocamp.

## OE enrichment 2026-11-29
Panel text for previously empty/short structures was enriched from OpenEvidence
(Q1-Q10, distilled notes in `~/workspace/brain-3d/oe-batch1-notes.md` and
`oe-batch2-notes.md`; integration script `tools/enrich-content.py`). Each enriched
entry carries an `oe_url` shown in the info panel as "Source: OpenEvidence".
Lesson-curated entries were left untouched; definition-only entries kept their
definition and gained the missing fields.

Coverage (437 structures; full = >=3 text fields, auto = 1-2, empty = 0):
- Before: full 92, auto 183, empty 162 (core: full 64, auto 110, empty 97).
  Original lesson-build meta (curated-based): full 162, auto 113, empty 162
  (core: 107/67/97).
- After: full 278, auto 159, empty 0 (core: full 183, auto 88, empty 0).
- 162 empty entries filled (88 unique labels), 24 definition-only entries
  enriched, 186 entries now carry an OpenEvidence source link.

OpenEvidence answers used:
- Q1 thalamic nuclei: https://www.openevidence.com/ask/fa1108f8-d88e-4e74-99d3-b893ac047ca0
- Q2 hypothalamus: https://www.openevidence.com/ask/3913e21f-039c-4c16-8c09-64e453d732f3
- Q3 brainstem nuclei: https://www.openevidence.com/ask/c1300d90-7de6-420b-a861-e6bbbecd75fe
- Q4 deep grey: https://www.openevidence.com/ask/146ef927-23c3-4e79-8e3b-666f471ca7d7
- Q5 small vessels: https://www.openevidence.com/ask/42fc71f9-694e-4d9f-8309-9bb4dacf3fd0
- Q6 cortical sulci/gyri: https://www.openevidence.com/ask/2038d571-d7a2-4b28-ad4a-d72c009cda8f
- Q7 cerebellar lobules: https://www.openevidence.com/ask/40c0ab39-585f-4ac1-8c84-d2e4e4749740
- Q8 white matter tracts: https://www.openevidence.com/ask/4164d211-5c0f-4d75-bd36-d16e9d450dfc
- Q9 cranial nerves: https://www.openevidence.com/ask/d73e264d-bd2f-4a2f-b07b-97fdfcaff836
- Q10 planum/Heschl/Jensen: https://www.openevidence.com/ask/2eae1f13-3794-4dad-a40a-4cfc9d21ef77

Pre-enrichment backup: `~/workspace/brain-3d/structures-content.pre-oe-2026-11-29.json`.
Headless test: `tools/test-oe.mjs`.

## Phase 3 (2026-11-29)
Phase 3 data lives in `src/phase3-data.js` (merged into the Phase 2 collections
in `main.js` — extended, never replaced):

- **8 new lesions** (14 total): craniopharyngioma, medulloblastoma, colloid cyst,
  pineal tumor, AVM, pontine cavernoma, Moyamoya (2 markers), metastasis
  (3 markers). Panels enriched from OpenEvidence Batch 3
  (`~/workspace/brain-3d/oe-batch3-notes.md`): Q11 tumors
  (https://www.openevidence.com/ask/5499f8d5-fe4c-4f5a-b854-a7812f7c06e5),
  Q12 vascular + metastasis
  (https://www.openevidence.com/ask/b32ebe51-0f55-4180-9b40-9c36c8686995).
  Each panel carries `oe_url`, rendered as "Source: OpenEvidence"
  (`lesion-oe-wrap` in index.html + `oeLink()` in main.js).
- **6 new approaches** (10 total): orbitozygomatic, far lateral, Kawase,
  presigmoid, supraorbital keyhole, transsphenoidal (EEA) — all 10 approaches
  render a transparent corridor cone (Phase 2 cones in `PHASE2_CONES`).
  Panels enriched from Q13 skull-base approaches
  (https://www.openevidence.com/ask/0042ecb5-8e23-4485-895b-554d94d803d1),
  `oe_url` rendered in `approach-oe-wrap`.
- **Tours S2/S4/S5/S6** added (6 tours total, one per Surgical Anatomy session).
- **Entry Zones mode**: 7 brainstem safe-entry-zone markers (OE Q3).
- **DBS overlay**: Vim, STN, GPi, ANT (OE Q1/Q4).
- **Quiz**: category filter + streak counter. **Microscope toggle**: FOV 25 +
  vignette.

Headless test: `tools/test-phase3.mjs` — PASS, zero console errors
(counts 14/10/6/7/4/10 cones; Insula + MCA + S1 regression; OE links verified:
8 lesions + 6 approaches carry `oe_url`). Deployed 2026-11-29 to
http://206.1.100.15/brain-3d/ and pushed to
https://github.com/dibthedamini/brain-3d-atlas.
Deferred (not in Phase 3 scope): CSF-flow animation, MRI slice sync.
