# Brain 3D Atlas — Interactive Neurosurgical Anatomy

Interactive 3D brain anatomy atlas for neurosurgery residents, built with Three.js (Vite + vanilla Three.js). Live demo: http://206.1.100.15/brain-3d/

## What's inside

- **437 segmented structures** (every gyrus/sulcus L/R, deep nuclei, ventricles, Circle of Willis with M1/M2/M3, dural sinuses, falx/tentorium, cranial nerves I–XII, white-matter tracts), each a separate mesh with Terminologia Anatomica 2 names.
- **Anatomy mode**: click any structure for an info panel (definition, relations, function, clinical pearl, surgical note) sourced from neurosurgery study lessons and OpenEvidence (10 grouped queries, 2026-11-29 — every empty structure enriched, 186 entries carry an OpenEvidence source link). Layer panel (12 categories, opacity/isolate), 3-axis clipping planes, CSS2D labels, search + fly-to, 7 preset views.
- **Lesions**: 14 lesion presets (convexity meningioma, MCA bifurcation aneurysm, vestibular schwannoma, pituitary adenoma, epidural hematoma, insular glioma + craniopharyngioma, medulloblastoma, colloid cyst, pineal tumor, AVM, pontine cavernoma, Moyamoya, metastasis) with site/signs/imaging/approach/board-pearl panels; Phase 3 panels enriched from OpenEvidence Q11–Q12 with source links.
- **Approaches**: 10 surgical approach presets (pterional, retrosigmoid, interhemispheric, suboccipital + orbitozygomatic, far lateral, Kawase, presigmoid, supraorbital keyhole, transsphenoidal/EEA) with camera + layer state + target/at-risk structures + transparent corridor cones; Phase 3 panels enriched from OpenEvidence Q13.
- **Guided tours**: all 6 Surgical Anatomy sessions (S1 lateral surface→ventricle, S2 internal capsule & deep structures, S3 vessels→Circle of Willis, S4 basal vein of Rosenthal & medial surface, S5 posterior fossa & vertebrobasilar, S6 CPA & cerebellar arteries).
- **Entry Zones mode**: 7 brainstem safe-entry-zone markers (perioculomotor, supra/infracollicular, supra/infrafacial, transolivary, area acustica). **DBS overlay**: Vim, STN, GPi, ANT targets. **Quiz mode** with categories + streak, **microscope toggle** (narrow FOV + vignette).
- Performance: optimized model 597K triangles / 2.87 MB GLB (Draco), on-demand rendering, quality switch (High/Balanced/Fast), mobile bottom-sheet UI.

## Model & license

Brain model: [Brain Project](https://github.com/itayinbarr/brainproject) (`brain.glb`), derived from Z-Anatomy / BodyParts3D, licensed **CC BY-SA 4.0** — attribution required, ShareAlike applies to the model. Site code is free to reuse.

## Run locally

```bash
cd app
npm install
npm run dev    # or: npm run build && serve dist/
```

## Layout

- `app/` — Vite app source (`src/`, `public/` data+models, `tools/` build/optimize/test scripts), `app/dist/` — production build
- `models/` — original model + manifest
- `ROADMAP.md`, `PHASE0-REPORT.md` — project roadmap and model measurements
- `oe-batch1-notes.md`, `oe-batch2-notes.md`, `oe-batch3-notes.md` — OpenEvidence source notes behind the panel texts

Phase 3 (14 lesions, 10 approaches with corridor cones, 6 tours, entry zones, DBS overlay, quiz categories, microscope mode) shipped 2026-11-29 — see ROADMAP.md. Deferred: CSF-flow animation, MRI slice sync.
