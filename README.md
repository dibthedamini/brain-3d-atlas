# Brain 3D Atlas — Interactive Neurosurgical Anatomy

Interactive 3D brain anatomy atlas for neurosurgery residents, built with Three.js (Vite + vanilla Three.js). Live demo: http://206.1.100.15/brain-3d/

## What's inside

- **437 segmented structures** (every gyrus/sulcus L/R, deep nuclei, ventricles, Circle of Willis with M1/M2/M3, dural sinuses, falx/tentorium, cranial nerves I–XII, white-matter tracts), each a separate mesh with Terminologia Anatomica 2 names.
- **Anatomy mode**: click any structure for an info panel (definition, relations, function, clinical pearl, surgical note) sourced from neurosurgery study lessons and OpenEvidence (10 grouped queries, 2026-11-29 — every empty structure enriched, 186 entries carry an OpenEvidence source link). Layer panel (12 categories, opacity/isolate), 3-axis clipping planes, CSS2D labels, search + fly-to, 7 preset views.
- **Lesions**: 6 lesion presets (convexity meningioma, MCA bifurcation aneurysm, vestibular schwannoma, pituitary adenoma, epidural hematoma, insular glioma) with site/signs/imaging/approach panels.
- **Approaches**: 4 surgical approach presets (pterional, retrosigmoid, interhemispheric, suboccipital) with camera + layer state + at-risk structures.
- **Guided tours** (Session 1 lateral surface→ventricle, Session 3 vessels→Circle of Willis) and **quiz mode**.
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
- `oe-batch1-notes.md`, `oe-batch2-notes.md` — OpenEvidence source notes behind the panel texts

Phase 3 (more lesions/approaches, skull-base, surgeon mode) is planned — see ROADMAP.md.
