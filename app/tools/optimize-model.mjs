// Optimize brain.glb: weld + per-category simplify, preserving all 437 nodes/extras.
// Outputs draco + meshopt variants for comparison. Original is never modified.
import { NodeIO } from '@gltf-transform/core';
import { KHRDracoMeshCompression, EXTMeshoptCompression, KHRMaterialsIOR, KHRMaterialsSpecular } from '@gltf-transform/extensions';
import { weld, simplifyPrimitive, getGLPrimitiveCount, meshopt } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import fs from 'node:fs';

const SRC = 'public/models/brain.glb';

// Per-category simplify targets: {ratio, error}. Thin structures keep more detail;
// cortex needs higher error tolerance or the simplifier stops immediately.
const TARGET = {
  cortex:         { ratio: 0.30, error: 0.01 },
  tracts:         { ratio: 0.30, error: 0.003 },
  cerebellum:     { ratio: 0.35, error: 0.003 },
  brainstem:      { ratio: 0.40, error: 0.003 },
  diencephalon:   { ratio: 0.40, error: 0.003 },
  deep_grey:      { ratio: 0.40, error: 0.003 },
  white_matter:   { ratio: 0.30, error: 0.002 },
  meninges_dura:  { ratio: 0.40, error: 0.003 },
  ventricles:     { ratio: 0.40, error: 0.003 },
  arteries:       { ratio: 0.40, error: 0.003 },
  veins_sinuses:  { ratio: 0.40, error: 0.003 },
  cranial_nerves: { ratio: 0.40, error: 0.003 },
};
const MIN_TRIS = 300; // skip tiny primitives entirely

function triCount(prim) { return getGLPrimitiveCount(prim); }

function collectStats(doc) {
  let tris = 0;
  const byCat = new Map();
  const nodeCat = new Map();
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    nodeCat.set(mesh, (node.getExtras() || {}).bx_cat || 'unknown');
  }
  for (const mesh of doc.getRoot().listMeshes()) {
    const cat = nodeCat.get(mesh) || 'unknown';
    for (const prim of mesh.listPrimitives()) {
      const t = triCount(prim);
      tris += t;
      byCat.set(cat, (byCat.get(cat) || 0) + t);
    }
  }
  const nodes = doc.getRoot().listNodes();
  const bxIds = nodes.map((n) => (n.getExtras() || {}).bx_id).filter((v) => v !== undefined);
  return { tris, byCat: Object.fromEntries([...byCat].sort((a, b) => b[1] - a[1])), nodeCount: nodes.length, bxCount: bxIds.length, bxSet: new Set(bxIds) };
}

async function makeIO() {
  return new NodeIO()
    .registerExtensions([KHRDracoMeshCompression, EXTMeshoptCompression, KHRMaterialsIOR, KHRMaterialsSpecular])
    .registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'draco3d.encoder': await draco3d.createEncoderModule(),
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });
}

async function build(compress) {
  const io = await makeIO();
  const doc = await io.read(SRC);
  const before = collectStats(doc);
  await doc.transform(weld({ tolerance: 0.0001 }));
  const nodeCat = new Map();
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (mesh) nodeCat.set(mesh, (node.getExtras() || {}).bx_cat || 'cortex');
  }
  let simplified = 0, skipped = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    const cat = nodeCat.get(mesh) || 'cortex';
    const t = TARGET[cat] || { ratio: 0.4, error: 0.003 };
    for (const prim of mesh.listPrimitives()) {
      if (triCount(prim) < MIN_TRIS) { skipped++; continue; }
      simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: t.ratio, error: t.error, lockBorder: true });
      simplified++;
    }
  }
  const after = collectStats(doc);
  if (compress === 'draco') {
    doc.createExtension(KHRDracoMeshCompression)
      .setRequired(true)
      .setEncoderOptions({
        method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER,
        encodeSpeed: 5, decodeSpeed: 5,
        quantizationVolume: 'mesh',
        quantizationBits: { POSITION: 14, NORMAL: 10, TEX_COORD: 12 },
      });
  } else {
    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  }
  const out = compress === 'draco' ? 'public/models/brain-optimized-draco.glb' : 'public/models/brain-optimized-meshopt.glb';
  await io.write(out, doc);
  const size = fs.statSync(out).size;
  const io2 = await makeIO();
  const doc2 = await io2.read(out);
  const verify = collectStats(doc2);
  const missing = [...before.bxSet].filter((id) => !verify.bxSet.has(id));
  console.log(JSON.stringify({
    compress, out, sizeBytes: size,
    trisBefore: before.tris, trisAfter: after.tris, trisVerify: verify.tris,
    nodesBefore: before.nodeCount, nodesVerify: verify.nodeCount,
    bxBefore: before.bxCount, bxVerify: verify.bxCount, missingCount: missing.length, missingBx: missing.slice(0, 10),
    simplifiedPrims: simplified, skippedPrims: skipped,
    byCatBefore: before.byCat, byCatAfter: after.byCat,
  }, null, 2));
}

console.log(`SOURCE ${SRC} ${fs.statSync(SRC).size} bytes`);
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
await build('draco');
await build('meshopt');
