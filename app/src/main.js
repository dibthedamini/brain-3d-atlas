import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import './styles.css';
import { LESIONS as LESIONS2, APPROACHES as APPROACHES2, TOURS as TOURS2, LESSON_LINKS, LESSON_TITLES } from './phase2-data.js';
import { LESIONS3, APPROACHES3, PHASE2_CONES, TOURS3, ENTRY_ZONES, DBS_TARGETS } from './phase3-data.js';

// Phase 3 merge: extend (never replace) the Phase 2 collections.
const LESIONS = [...LESIONS2, ...LESIONS3];
const APPROACHES = [...APPROACHES2.map((a) => ({ ...a, cone: PHASE2_CONES[a.id] || null })), ...APPROACHES3];
const TOURS = [...TOURS2, ...TOURS3];
{
  const pit = LESIONS.find((l) => l.id === 'pituitary-adenoma');
  if (pit && !pit.approaches.length) pit.approaches = ['transsphenoidal'];
}

const BASE = import.meta.env.BASE_URL || './';
const MODEL_OPTIMIZED_URL = `${BASE}models/brain-optimized.glb`;
const MODEL_ORIGINAL_URL = `${BASE}models/brain.glb`;
const MANIFEST_URL = `${BASE}models/manifest.json`;
const CONTENT_URL = `${BASE}data/structures-content.json`;
const DRACO_PATH = `${BASE}decoders/draco/`;

const IS_MOBILE = window.matchMedia('(max-width: 900px)').matches || 'ontouchstart' in window;
// Render quality: pixel-ratio caps. Mobile defaults to Balanced.
const QUALITY = { high: 2, balanced: 1.5, fast: 1 };
let qualityMode = IS_MOBILE ? 'balanced' : 'high';
function pixelRatioFor(mode) {
  return Math.min(window.devicePixelRatio || 1, QUALITY[mode] || 1.5);
}

// Anatomical palette per manifest category (model colors; UI stays B&W)
const CATEGORY_COLORS = {
  cortex: 0xd9a08a,
  arteries: 0xc0392b,
  veins_sinuses: 0x2e5aa8,
  deep_grey: 0x8e6b4a,
  diencephalon: 0xa67c52,
  brainstem: 0xcbb59a,
  cerebellum: 0xb07d5f,
  ventricles: 0x7fc4bd,
  cranial_nerves: 0xe6c84f,
  tracts: 0x9db8d2,
  white_matter: 0xe8e2d6,
  meninges_dura: 0xb8b0a4,
};
const CATEGORY_ORDER = [
  'cortex', 'arteries', 'veins_sinuses', 'deep_grey', 'diencephalon',
  'brainstem', 'cerebellum', 'ventricles', 'cranial_nerves', 'tracts',
  'white_matter', 'meninges_dura',
];

const $ = (id) => document.getElementById(id);
const host = $('canvas-host');
const loadingEl = $('loading');
const progressBar = $('progress-bar');
const progressText = $('progress-text');
const loadingError = $('loading-error');
const hoverTip = $('hover-tip');

let manifest = null;
let manifestByName = new Map(); // trimmed name -> node
let manifestById = new Map(); // bx_id -> node
let meshes = []; // THREE.Mesh[] (563 primitive meshes for 437 structures)
let meshesByCategory = new Map();
let selected = null; // representative mesh of selected structure group
let selectedGroup = []; // all primitive meshes of selected structure
let hovered = null;
let hoveredGroup = [];
let worldBox = null;
let fitDistance = 0.5;
const viewCenter = new THREE.Vector3(0, 0, 0);
let flyAnim = null;
let labelsEnabled = false;
let needsRender = true; // on-demand rendering flag (declared early: resize() runs at startup)
const labelObjects = new Map(); // mesh -> CSS2DObject

// ---------- Renderer / Scene ----------
function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}
if (!webglAvailable()) {
  showError('WebGL is not available in this browser, so the 3D brain cannot be displayed.\nTry a recent Chrome, Edge, Firefox or Safari with hardware acceleration enabled.');
  throw new Error('WebGL unavailable');
}
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  showError(`Could not create a WebGL renderer.\n${e && e.message ? e.message : e}\nTry enabling hardware acceleration or another browser.`);
  throw e;
}
renderer.setPixelRatio(pixelRatioFor(qualityMode));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true;
host.appendChild(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  showError('The WebGL context was lost (often due to low GPU memory).\nReload the page; on weak phones, switch Quality to Fast.');
  loadingEl.classList.remove('done');
});

const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.className = 'label-renderer';
labelRenderer.domElement.style.pointerEvents = 'none';
host.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf4f4f4);

const camera = new THREE.PerspectiveCamera(45, 1, 0.001, 20);
camera.position.set(0.35, 0.18, 0.42);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.zoomToCursor = true;
controls.rotateSpeed = 0.9;
controls.panSpeed = 0.9;
controls.zoomSpeed = 1.0;
controls.autoRotateSpeed = 1.2;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
controls.minDistance = 0.04;
controls.maxDistance = 3;
controls.target.set(0, 0, 0);
controls.addEventListener('change', () => requestRender());

scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 1.15));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
keyLight.position.set(0.6, 0.9, 0.7);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xffffff, 0.7);
fillLight.position.set(-0.7, 0.2, -0.6);
scene.add(fillLight);

// Clipping planes (world space, model centered at origin)
// Axial: keep y <= c ; Coronal: keep z <= c ; Sagittal: keep x <= c
const clipPlanes = {
  axial: new THREE.Plane(new THREE.Vector3(0, -1, 0), 10),
  coronal: new THREE.Plane(new THREE.Vector3(0, 0, -1), 10),
  sagittal: new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10),
};
const clipEnabled = { axial: false, coronal: false, sagittal: false };
function activeClipPlanes() {
  const arr = [];
  if (clipEnabled.axial) arr.push(clipPlanes.axial);
  if (clipEnabled.coronal) arr.push(clipPlanes.coronal);
  if (clipEnabled.sagittal) arr.push(clipPlanes.sagittal);
  return arr;
}
function refreshClipping() {
  const arr = activeClipPlanes();
  for (const m of meshes) {
    m.material.clippingPlanes = arr.length ? arr : null;
    m.material.needsUpdate = true;
  }
  requestRender();
}

function resize() {
  const w = host.clientWidth || 1;
  const h = host.clientHeight || 1;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
  requestRender();
}
window.addEventListener('resize', resize);
resize();

// ---------- Loading ----------
function setProgress(pct, text) {
  progressBar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  progressText.textContent = text || `${Math.round(pct)}%`;
}
function showError(msg) {
  loadingError.hidden = false;
  loadingError.textContent = String(msg);
  progressText.textContent = 'Failed to load.';
}

async function loadManifest() {
  const res = await fetch(MANIFEST_URL);
  if (!res.ok) throw new Error(`manifest.json HTTP ${res.status}`);
  manifest = await res.json();
  manifestByName = new Map();
  manifestById = new Map();
  for (const n of manifest.nodes) {
    manifestByName.set(String(n.name).trim(), n);
    manifestById.set(n.id, n);
  }
  return manifest;
}

function loadModel(url) {
  return new Promise((resolve, reject) => {
    const manager = new THREE.LoadingManager();
    manager.onError = (u) => showError(`Failed to load: ${u}`);
    const draco = new DRACOLoader(manager);
    draco.setDecoderPath(DRACO_PATH);
    draco.setDecoderConfig({ type: 'wasm' });
    const loader = new GLTFLoader(manager);
    loader.setDRACOLoader(draco);
    loader.load(
      url,
      (gltf) => { setProgress(88, 'Decode — decompressing geometry…'); resolve(gltf); },
      (ev) => {
        if (ev && ev.total) {
          const pct = 10 + (ev.loaded / ev.total) * 75;
          setProgress(pct, `Download — model ${(ev.loaded / 1048576).toFixed(1)} / ${(ev.total / 1048576).toFixed(1)} MB (${Math.round((ev.loaded / ev.total) * 100)}%)`);
        }
      },
      (err) => reject(err)
    );
  });
}
async function loadModelWithFallback() {
  try {
    return { gltf: await loadModel(MODEL_OPTIMIZED_URL), optimized: true };
  } catch (e) {
    console.warn('Optimized model failed, falling back to original:', e);
    setProgress(12, 'Download — optimized model unavailable, using original…');
    return { gltf: await loadModel(MODEL_ORIGINAL_URL), optimized: false };
  }
}

function prepareModel(gltf) {
  const root = gltf.scene;
  // Center at origin
  const box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const wrapper = new THREE.Group();
  root.position.sub(center);
  wrapper.add(root);
  scene.add(wrapper);
  worldBox = new THREE.Box3().setFromObject(wrapper);
  const wsize = worldBox.getSize(new THREE.Vector3());
  fitDistance = Math.max(wsize.x, wsize.y, wsize.z) * 1.55;
  controls.maxDistance = fitDistance * 5;
  controls.minDistance = Math.max(fitDistance * 0.05, 0.005);

  meshes = [];
  meshesByCategory = new Map();
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    // GLTFLoader sanitizes obj.name; original name is in userData.name,
    // and glTF extras (bx_id, bx_cat, ...) are assigned to userData.
    // For multi-primitive meshes the node becomes a Group and the
    // primitive Meshes are children WITHOUT extras -> walk up parents.
    let holder = obj;
    while (holder && holder.userData && holder.userData.bx_id === undefined && !holder.userData.name) {
      holder = holder.parent;
    }
    const hud = (holder && holder.userData) || {};
    const rawName = hud.name || (obj.userData && obj.userData.name) || obj.name || '';
    const bxId = hud.bx_id !== undefined ? hud.bx_id : obj.userData ? obj.userData.bx_id : undefined;
    const info =
      (bxId !== undefined && manifestById.get(bxId)) ||
      manifestByName.get(rawName.trim()) ||
      manifestByName.get((obj.name || '').trim()) ||
      null;
    const category = (info && info.category) || hud.bx_cat || (obj.userData && obj.userData.bx_cat) || 'cortex';
    // Clone material per mesh so highlight/opacity/clipping are independent.
    // Original GLB materials carry emissive [1,1,1]; reset it.
    const old = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(CATEGORY_COLORS[category] ?? 0xcccccc),
      roughness: 0.62,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    if (old && old.map) mat.map = old.map;
    mat.emissive = new THREE.Color(0x000000);
    mat.clipShadows = true;
    obj.material = mat;
    obj.frustumCulled = true;
    obj.userData.brain = {
      bxId: info ? info.id : bxId,
      name: info ? info.name : rawName,
      label: (info && info.label) || rawName.replace(/\.(l|r)$/i, ''),
      category,
      side: (info && info.side) || hud.bx_side || (obj.userData && obj.userData.bx_side) || '',
      region: (info && info.region) || '',
      ta2: (info && info.ta2) || [],
      core: !!(info && info.core),
    };
    meshes.push(obj);
    if (!meshesByCategory.has(category)) meshesByCategory.set(category, []);
    meshesByCategory.get(category).push(obj);
  });
  // Default: tracts + meninges slightly transparent so cortex reads first
  applyCategoryOpacity('tracts', 0.55, false);
  applyCategoryOpacity('meninges_dura', 0.45, false);
  applyCategoryOpacity('ventricles', 0.85, false);
  // Frame on the brain core (cortex/cerebellum/brainstem), not the full
  // bbox which includes long cranial/spinal nerves down the neck.
  const coreBox = new THREE.Box3();
  for (const m of meshes) {
    const c = m.userData.brain.category;
    if (c === 'cortex' || c === 'cerebellum' || c === 'brainstem' || c === 'diencephalon') {
      coreBox.expandByObject(m);
    }
  }
  if (!coreBox.isEmpty()) {
    const cs = coreBox.getSize(new THREE.Vector3());
    fitDistance = Math.max(cs.x, cs.y, cs.z) * 1.9;
    viewCenter.copy(coreBox.getCenter(new THREE.Vector3()));
    controls.minDistance = Math.max(fitDistance * 0.05, 0.005);
    controls.maxDistance = fitDistance * 5;
  }
  // Mobile default: hide the two heaviest decorative systems to cut draw
  // calls; user can re-enable them from the Layers panel.
  if (IS_MOBILE) {
    for (const cat of ['tracts', 'cranial_nerves']) {
      for (const m of meshesByCategory.get(cat) || []) m.visible = false;
    }
  }
  return { count: meshes.length, size: wsize };
}

// ---------- Selection / highlight ----------
const EMISSIVE_NONE = new THREE.Color(0x000000);
const EMISSIVE_HOVER = new THREE.Color(0x4a2c00);
const EMISSIVE_SELECTED = new THREE.Color(0xff8c1a);

function groupOf(mesh) {
  if (!mesh) return [];
  const id = mesh.userData.brain.bxId;
  if (id === undefined || id === null) return [mesh];
  return meshes.filter((m) => m.userData.brain.bxId === id);
}
const approachMarks = new Map(); // mesh -> THREE.Color (target green / at-risk red)
function refreshEmissive() {
  const sel = new Set(selectedGroup);
  const hov = new Set(hoveredGroup);
  for (const m of meshes) {
    if (sel.has(m)) m.material.emissive.copy(EMISSIVE_SELECTED);
    else if (approachMarks.has(m)) m.material.emissive.copy(approachMarks.get(m));
    else if (hov.has(m)) m.material.emissive.copy(EMISSIVE_HOVER);
    else m.material.emissive.copy(EMISSIVE_NONE);
  }
  requestRender();
}

function sideLabel(side) {
  if (side === 'left') return 'Left';
  if (side === 'right') return 'Right';
  if (side === 'median') return 'Median (midline)';
  return side || '—';
}
function categoryLabel(cat) {
  const c = manifest && manifest.categories && manifest.categories[cat];
  return c ? c.label : cat;
}

function selectMesh(mesh, { fly = false } = {}) {
  selected = mesh || null;
  selectedGroup = groupOf(selected);
  refreshEmissive();
  updateInfoPanel();
  updateSelectedLabel();
  if (mesh && fly) flyToMesh(mesh);
}

function updateInfoPanel() {
  const empty = $('info-empty');
  const body = $('info-body');
  if (!selected) {
    empty.hidden = false;
    body.hidden = true;
    return;
  }
  const d = selected.userData.brain;
  empty.hidden = true;
  body.hidden = false;
  $('info-name').textContent = d.side && d.side !== 'median' ? `${d.label} (${sideLabel(d.side)})` : d.label;
  $('info-category').textContent = categoryLabel(d.category);
  $('info-side').textContent = sideLabel(d.side);
  $('info-region').textContent = d.region || '—';
  $('info-ta2').textContent = d.ta2 && d.ta2.length ? d.ta2.join(' › ') : '—';
  // Phase 2 enriched educational content
  const c = contentFor(d);
  const fields = [
    ['definition', 'info-definition'],
    ['relations', 'info-relations'],
    ['function', 'info-function'],
    ['clinical_pearl', 'info-clinical'],
    ['surgical_note', 'info-surgical'],
  ];
  for (const [key, elId] of fields) {
    const wrap = document.querySelector(`#info-content [data-field="${key}"]`);
    const val = c && c[key] ? String(c[key]).trim() : '';
    if (wrap) wrap.hidden = !val;
    const el = $(elId);
    if (el) el.textContent = val;
  }
  const lessonsWrap = $('info-lessons-wrap');
  const lessonsEl = $('info-lessons');
  const sess = (c && c.lessons) || [];
  lessonsEl.innerHTML = '';
  if (sess.length) {
    lessonsWrap.hidden = false;
    for (const s of sess) {
      const a = document.createElement('a');
      a.href = LESSON_LINKS[s];
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = `Related lesson: ${LESSON_TITLES[s]}`;
      lessonsEl.appendChild(a);
    }
  } else {
    lessonsWrap.hidden = true;
  }
  const oeWrap = $('info-oe-wrap');
  const oeEl = $('info-oe');
  oeEl.innerHTML = '';
  if (c && c.oe_url) {
    oeWrap.hidden = false;
    const a = document.createElement('a');
    a.href = c.oe_url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Source: OpenEvidence';
    oeEl.appendChild(a);
  } else {
    oeWrap.hidden = true;
  }
}

// ---------- Labels ----------
function meshCenterLocal(mesh) {
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox.getCenter(new THREE.Vector3());
}
function ensureLabel(mesh) {
  if (labelObjects.has(mesh)) return labelObjects.get(mesh);
  const d = mesh.userData.brain;
  const div = document.createElement('div');
  div.className = 'label3d';
  div.textContent = d.side && d.side !== 'median' ? `${d.label} (${d.side === 'left' ? 'L' : 'R'})` : d.label;
  div.title = d.label;
  div.addEventListener('click', (e) => {
    e.stopPropagation();
    selectMesh(mesh, { fly: true });
  });
  const obj = new CSS2DObject(div);
  obj.position.copy(meshCenterLocal(mesh));
  mesh.add(obj);
  labelObjects.set(mesh, obj);
  return obj;
}
function removeLabel(mesh) {
  const obj = labelObjects.get(mesh);
  if (obj) {
    mesh.remove(obj);
    labelObjects.delete(mesh);
  }
}
function updateSelectedLabel() {
  // One label per structure group (attached to representative mesh).
  // Selected label always visible (even if bulk labels off).
  for (const [mesh, obj] of labelObjects) {
    obj.element.classList.toggle('selected', mesh === selected);
  }
  if (selected) {
    const o = ensureLabel(selected);
    o.visible = true;
    o.element.classList.add('selected');
  }
  if (!labelsEnabled) {
    for (const [mesh, obj] of labelObjects) obj.visible = mesh === selected;
  }
}
function refreshBulkLabels() {
  const note = $('label-note');
  if (!labelsEnabled) {
    for (const [mesh, obj] of labelObjects) obj.visible = mesh === selected;
    note.textContent = selected ? 'Label shown for selected structure.' : '';
    requestRender();
    return;
  }
  // One label per visible structure (first primitive mesh of each group)
  const seen = new Set();
  const candidates = [];
  for (const m of meshes) {
    const id = m.userData.brain.bxId;
    const key = id !== undefined && id !== null ? `id:${id}` : `mesh:${m.uuid}`;
    if (seen.has(key)) {
      if (labelObjects.has(m)) labelObjects.get(m).visible = false;
      continue;
    }
    seen.add(key);
    if (m.visible && m.userData.brain.core) candidates.push(m);
    else if (labelObjects.has(m)) labelObjects.get(m).visible = false;
  }
  // On mobile, cap bulk labels to the nearest structures to avoid overlap.
  let toShow = candidates;
  if (IS_MOBILE && candidates.length > 60) {
    const wp = new THREE.Vector3();
    toShow = candidates
      .map((m) => ({ m, d: m.getWorldPosition(wp).distanceTo(camera.position) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 60)
      .map((x) => x.m);
    const keep = new Set(toShow);
    for (const m of candidates) if (!keep.has(m) && labelObjects.has(m)) labelObjects.get(m).visible = false;
  }
  for (const m of toShow) ensureLabel(m).visible = true;
  note.textContent = IS_MOBILE && candidates.length > 60
    ? `${toShow.length} nearest core labels shown (mobile cap).`
    : `${toShow.length} core labels shown. Hide layers to reduce clutter.`;
  updateSelectedLabel();
  requestRender();
}

// ---------- Picking ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;

function pickAt(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const visible = meshes.filter((m) => m.visible);
  const hits = raycaster.intersectObjects(visible, false);
  return hits.length ? hits[0].object : null;
}

let hoverQueued = null;
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!meshes.length || e.pointerType === 'touch') return;
  // Throttle hover raycasts to one per frame.
  hoverQueued = { x: e.clientX, y: e.clientY };
});
function processHover() {
  if (!hoverQueued) return;
  const { x, y } = hoverQueued;
  hoverQueued = null;
  const hit = pickAt(x, y);
  if (hit !== hovered) {
    hovered = hit;
    hoveredGroup = groupOf(hovered);
    refreshEmissive();
    renderer.domElement.style.cursor = hit ? 'pointer' : '';
  }
  if (hit) {
    const d = hit.userData.brain;
    hoverTip.hidden = false;
    hoverTip.textContent = d.side && d.side !== 'median' ? `${d.label} (${sideLabel(d.side)})` : d.label;
    const rect = host.getBoundingClientRect();
    hoverTip.style.left = `${x - rect.left + 12}px`;
    hoverTip.style.top = `${y - rect.top + 12}px`;
  } else {
    hoverTip.hidden = true;
  }
}
renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});
let lastTap = { t: 0, x: 0, y: 0 };
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const dx = e.clientX - downPos.x;
  const dy = e.clientY - downPos.y;
  downPos = null;
  if (Math.hypot(dx, dy) > 6) return; // was a drag
  // Phase 3: entry-zone / DBS markers take priority when visible.
  const mk = markerPickAt(e.clientX, e.clientY);
  if (mk && mk.userData.zoneId) {
    const z = ENTRY_ZONES.find((x) => x.id === mk.userData.zoneId);
    if (z) { showEntryZone(z); return; }
  }
  if (mk && mk.userData.dbsId) {
    const t = DBS_TARGETS.find((x) => x.id === mk.userData.dbsId);
    if (t) { showDbsTarget(t); return; }
  }
  const hit = pickAt(e.clientX, e.clientY);
  if (quizActive) { quizPick(hit); return; }
  const now = performance.now();
  const isDoubleTap = now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 36;
  lastTap = { t: now, x: e.clientX, y: e.clientY };
  if (isDoubleTap && hit) selectMesh(hit, { fly: true });
  else selectMesh(hit);
});
renderer.domElement.addEventListener('dblclick', (e) => {
  const hit = pickAt(e.clientX, e.clientY);
  if (hit) selectMesh(hit, { fly: true });
});
renderer.domElement.addEventListener('pointerleave', () => {
  hovered = null;
  hoveredGroup = [];
  hoverTip.hidden = true;
  refreshEmissive();
});

// ---------- Camera fly / views ----------
function flyTo(position, target, duration = 900) {
  flyAnim = {
    t0: performance.now(),
    dur: duration,
    fromPos: camera.position.clone(),
    toPos: position.clone(),
    fromTarget: controls.target.clone(),
    toTarget: target.clone(),
  };
}
function flyToMesh(mesh) {
  const box = new THREE.Box3();
  for (const m of groupOf(mesh)) box.expandByObject(m);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const radius = Math.max(size.x, size.y, size.z, 0.01);
  const dir = camera.position.clone().sub(controls.target).normalize();
  if (dir.lengthSq() < 0.001) dir.set(1, 0.4, 1).normalize();
  const dist = THREE.MathUtils.clamp(radius * 3.2, 0.06, fitDistance * 1.2);
  flyTo(center.clone().add(dir.multiplyScalar(dist)), center);
}
function setView(name) {
  const c = viewCenter.clone();
  const d = fitDistance;
  const views = {
    'lateral-left': c.clone().add(new THREE.Vector3(d, 0.02 * d, 0)),
    'lateral-right': c.clone().add(new THREE.Vector3(-d, 0.02 * d, 0)),
    superior: c.clone().add(new THREE.Vector3(0, d, 0.02 * d)),
    inferior: c.clone().add(new THREE.Vector3(0, -d, 0.02 * d)),
    anterior: c.clone().add(new THREE.Vector3(0, 0.02 * d, d)),
    posterior: c.clone().add(new THREE.Vector3(0, 0.02 * d, -d)),
    medial: c.clone().add(new THREE.Vector3(d * 0.92, 0.12 * d, d * 0.38)),
  };
  const pos = views[name];
  if (!pos) return;
  if (name === 'medial') {
    // Reveal medial surface: cut left half at midline, view from left
    clipEnabled.sagittal = true;
    $('clip-sagittal-on').checked = true;
    $('clip-sagittal').value = '50';
    applyClipFromUI();
  }
  flyTo(pos, c);
}
document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => setView(btn.getAttribute('data-view')));
});
$('btn-reset-view').addEventListener('click', () => {
  flyTo(
    viewCenter.clone().add(new THREE.Vector3(fitDistance * 0.72, fitDistance * 0.38, fitDistance * 0.85)),
    viewCenter.clone()
  );
});

// ---------- Layers ----------
const layerState = new Map(); // cat -> {visible, opacity}
function applyCategoryOpacity(cat, opacity, updateUI = true) {
  const list = meshesByCategory.get(cat) || [];
  const transparent = opacity < 0.99;
  for (const m of list) {
    m.material.opacity = opacity;
    m.material.transparent = transparent;
    m.material.depthWrite = !transparent;
    m.material.needsUpdate = true;
  }
  const st = layerState.get(cat) || { visible: true, opacity: 1 };
  st.opacity = opacity;
  layerState.set(cat, st);
  if (updateUI) {
    const slider = document.querySelector(`[data-layer-opacity="${cat}"]`);
    if (slider) slider.value = String(Math.round(opacity * 100));
  }
  requestRender();
}
function applyCategoryVisible(cat, visible) {
  const list = meshesByCategory.get(cat) || [];
  for (const m of list) m.visible = visible;
  const st = layerState.get(cat) || { visible: true, opacity: 1 };
  st.visible = visible;
  layerState.set(cat, st);
  const chk = document.querySelector(`[data-layer-visible="${cat}"]`);
  if (chk) chk.checked = visible;
  if (labelsEnabled) refreshBulkLabels();
  requestRender();
}
function isolateCategory(cat) {
  for (const c of CATEGORY_ORDER) applyCategoryVisible(c, c === cat);
}
function isolateMesh(mesh) {
  const group = new Set(groupOf(mesh));
  for (const m of meshes) m.visible = group.has(m);
  // sync layer checkboxes: category of mesh stays checked only if all its meshes visible (they are not) -> uncheck all except keep simple: uncheck all
  for (const c of CATEGORY_ORDER) {
    const chk = document.querySelector(`[data-layer-visible="${c}"]`);
    if (chk) chk.checked = false;
    const st = layerState.get(c) || { visible: true, opacity: 1 };
    st.visible = false;
    layerState.set(c, st);
  }
  if (labelsEnabled) refreshBulkLabels();
}
function buildLayersUI() {
  const wrap = $('layers-list');
  wrap.innerHTML = '';
  for (const cat of CATEGORY_ORDER) {
    const meta = manifest.categories[cat];
    if (!meta) continue;
    layerState.set(cat, { visible: true, opacity: 1 });
    const row = document.createElement('div');
    row.className = 'layer-row';
    const hex = `#${new THREE.Color(CATEGORY_COLORS[cat] ?? 0xcccccc).getHexString()}`;
    row.innerHTML = `
      <div class="layer-head">
        <input type="checkbox" data-layer-visible="${cat}" checked aria-label="Show ${meta.label}" />
        <span class="layer-swatch" style="background:${hex}"></span>
        <span class="layer-name">${meta.label}</span>
        <span class="layer-count">${meta.count}</span>
      </div>
      <div class="layer-controls">
        <input type="range" min="5" max="100" value="100" data-layer-opacity="${cat}" aria-label="Opacity ${meta.label}" />
        <button type="button" data-layer-isolate="${cat}">Isolate</button>
      </div>`;
    wrap.appendChild(row);
  }
  wrap.querySelectorAll('[data-layer-visible]').forEach((el) => {
    el.addEventListener('change', () => applyCategoryVisible(el.getAttribute('data-layer-visible'), el.checked));
  });
  wrap.querySelectorAll('[data-layer-opacity]').forEach((el) => {
    el.addEventListener('input', () => applyCategoryOpacity(el.getAttribute('data-layer-opacity'), Number(el.value) / 100, false));
  });
  wrap.querySelectorAll('[data-layer-isolate]').forEach((el) => {
    el.addEventListener('click', () => isolateCategory(el.getAttribute('data-layer-isolate')));
  });
  // reflect defaults set in prepareModel
  applyCategoryOpacity('tracts', 0.55);
  applyCategoryOpacity('meninges_dura', 0.45);
  applyCategoryOpacity('ventricles', 0.85);
  if (IS_MOBILE) {
    // Match prepareModel(): these start hidden on mobile.
    for (const cat of ['tracts', 'cranial_nerves']) {
      const st = layerState.get(cat);
      if (st) st.visible = false;
      const chk = document.querySelector(`[data-layer-visible="${cat}"]`);
      if (chk) chk.checked = false;
    }
  }
}
$('btn-show-all').addEventListener('click', () => {
  for (const c of CATEGORY_ORDER) applyCategoryVisible(c, true);
});
$('btn-hide-all').addEventListener('click', () => {
  for (const c of CATEGORY_ORDER) applyCategoryVisible(c, false);
});

// ---------- Clipping UI ----------
function clipValue(axis, pct) {
  // pct 0..100 -> world coordinate along axis (100 = max = no cut)
  const min = worldBox.min;
  const max = worldBox.max;
  const t = pct / 100;
  if (axis === 'axial') return min.y + (max.y - min.y) * t;
  if (axis === 'coronal') return min.z + (max.z - min.z) * t;
  return min.x + (max.x - min.x) * t;
}
function applyClipFromUI() {
  clipEnabled.axial = $('clip-axial-on').checked;
  clipEnabled.coronal = $('clip-coronal-on').checked;
  clipEnabled.sagittal = $('clip-sagittal-on').checked;
  clipPlanes.axial.constant = clipValue('axial', Number($('clip-axial').value));
  clipPlanes.coronal.constant = clipValue('coronal', Number($('clip-coronal').value));
  clipPlanes.sagittal.constant = clipValue('sagittal', Number($('clip-sagittal').value));
  refreshClipping();
}
for (const id of ['clip-axial-on', 'clip-coronal-on', 'clip-sagittal-on', 'clip-axial', 'clip-coronal', 'clip-sagittal']) {
  $(id).addEventListener('input', applyClipFromUI);
  $(id).addEventListener('change', applyClipFromUI);
}
$('btn-reset-clip').addEventListener('click', () => {
  for (const id of ['clip-axial-on', 'clip-coronal-on', 'clip-sagittal-on']) $(id).checked = false;
  for (const id of ['clip-axial', 'clip-coronal', 'clip-sagittal']) $(id).value = '100';
  applyClipFromUI();
});

// ---------- Info actions ----------
function fadeOthers(mesh) {
  const group = new Set(groupOf(mesh));
  for (const m of meshes) {
    if (group.has(m)) continue;
    m.material.opacity = 0.12;
    m.material.transparent = true;
    m.material.depthWrite = false;
    m.material.needsUpdate = true;
  }
  requestRender();
}
function hideSelected(mesh) {
  for (const m of groupOf(mesh)) m.visible = false;
  selectMesh(null);
  if (labelsEnabled) refreshBulkLabels();
  requestRender();
}
function showAllStructures() {
  for (const c of CATEGORY_ORDER) applyCategoryVisible(c, true);
  for (const c of CATEGORY_ORDER) applyCategoryOpacity(c, 1);
  applyCategoryOpacity('tracts', 0.55);
  applyCategoryOpacity('meninges_dura', 0.45);
  applyCategoryOpacity('ventricles', 0.85);
  requestRender();
}
$('btn-fly').addEventListener('click', () => selected && flyToMesh(selected));
$('btn-isolate-one').addEventListener('click', () => selected && isolateMesh(selected));
$('btn-fade-others').addEventListener('click', () => selected && fadeOthers(selected));
$('btn-hide-one').addEventListener('click', () => selected && hideSelected(selected));
$('btn-show-all2').addEventListener('click', showAllStructures);
$('btn-clear').addEventListener('click', () => selectMesh(null));
$('chk-labels').addEventListener('change', (e) => {
  labelsEnabled = e.target.checked;
  refreshBulkLabels();
});

// ---------- Search ----------
const searchInput = $('search-input');
const searchResults = $('search-results');
function meshForManifestNode(node) {
  return (
    meshes.find((m) => m.userData.brain.bxId === node.id) ||
    meshes.find((m) => String(m.userData.brain.name).trim() === String(node.name).trim()) ||
    null
  );
}
function runSearch(q) {
  q = q.trim().toLowerCase();
  if (!q || !manifest) {
    searchResults.hidden = true;
    searchResults.innerHTML = '';
    return;
  }
  const hits = manifest.nodes
    .filter((n) => `${n.label} ${n.name} ${n.category} ${n.side}`.toLowerCase().includes(q))
    .slice(0, 50);
  if (!hits.length) {
    searchResults.innerHTML = '<button type="button" disabled>No matches</button>';
    searchResults.hidden = false;
    return;
  }
  searchResults.innerHTML = '';
  for (const n of hits) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `${n.label} (${sideLabel(n.side)}) <span class="sr-cat">— ${categoryLabel(n.category)}</span>`;
    b.addEventListener('click', () => {
      const mesh = meshForManifestNode(n);
      searchResults.hidden = true;
      if (mesh) {
        if (!mesh.visible) applyCategoryVisible(mesh.userData.brain.category, true);
        for (const m of groupOf(mesh)) m.visible = true;
        selectMesh(mesh, { fly: true });
      }
    });
    searchResults.appendChild(b);
  }
  searchResults.hidden = false;
}
searchInput.addEventListener('input', () => runSearch(searchInput.value));
searchInput.addEventListener('focus', () => runSearch(searchInput.value));
document.addEventListener('click', (e) => {
  if (!searchResults.contains(e.target) && e.target !== searchInput) searchResults.hidden = true;
});

// Mobile panels: bottom sheet
$('btn-panel').addEventListener('click', () => {
  $('side').classList.toggle('open');
  setTimeout(resize, 320);
});
const closeSheetBtn = $('btn-close-sheet');
if (closeSheetBtn) closeSheetBtn.addEventListener('click', () => {
  $('side').classList.remove('open');
  setTimeout(resize, 320);
});

// ---------- Toolbar: rotate / fullscreen / screenshot ----------
const rotateBtn = $('btn-rotate');
rotateBtn.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  rotateBtn.setAttribute('aria-pressed', String(controls.autoRotate));
  requestRender();
});
$('btn-fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (e) { console.warn('Fullscreen failed:', e); }
  setTimeout(resize, 100);
});
// --- Phase 3: microscope (surgeon) view ---
let microscopeOn = false;
function toggleMicroscope(force) {
  microscopeOn = typeof force === 'boolean' ? force : !microscopeOn;
  camera.fov = microscopeOn ? 25 : 45;
  camera.updateProjectionMatrix();
  controls.rotateSpeed = microscopeOn ? 0.35 : 0.9;
  controls.zoomSpeed = microscopeOn ? 0.5 : 1.0;
  controls.panSpeed = microscopeOn ? 0.45 : 0.9;
  $('microscope-vignette').hidden = !microscopeOn;
  $('btn-microscope').setAttribute('aria-pressed', String(microscopeOn));
  requestRender();
  return microscopeOn;
}
$('btn-microscope').addEventListener('click', () => toggleMicroscope());
$('btn-screenshot').addEventListener('click', () => {
  renderOnce();
  renderer.domElement.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `brain-atlas-${new Date().toISOString().replace(/[:.]/g, '-')}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
});

// ---------- Quality ----------
const qualitySelect = $('quality-select');
qualitySelect.value = qualityMode;
qualitySelect.addEventListener('change', () => {
  qualityMode = qualitySelect.value;
  renderer.setPixelRatio(pixelRatioFor(qualityMode));
  if (qualityMode === 'fast' && controls.autoRotate) {
    controls.autoRotate = false;
    rotateBtn.setAttribute('aria-pressed', 'false');
  }
  resize();
});

// ---------- Keyboard ----------
document.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  if (e.key === 'Escape') selectMesh(null);
  else if (e.key === 'f' || e.key === 'F') { if (selected) flyToMesh(selected); }
  else if (e.key === 'l' || e.key === 'L') {
    const chk = $('chk-labels');
    chk.checked = !chk.checked;
    labelsEnabled = chk.checked;
    refreshBulkLabels();
  } else if (e.key === 'r' || e.key === 'R') $('btn-reset-view').click();
});

// ---------- Compass (L/R/A/P/S/I) ----------
const compassLabels = [...document.querySelectorAll('.compass-label')];
const COMPASS_AXES = {
  px: new THREE.Vector3(1, 0, 0),  // Left
  nx: new THREE.Vector3(-1, 0, 0), // Right
  pz: new THREE.Vector3(0, 0, 1),  // Anterior
  nz: new THREE.Vector3(0, 0, -1), // Posterior
  py: new THREE.Vector3(0, 1, 0),  // Superior
  ny: new THREE.Vector3(0, -1, 0), // Inferior
};
const _cv = new THREE.Vector3();
function updateCompass() {
  const R = 30; // px radius inside the 84px dial (68px on mobile -> scaled by CSS size)
  const dial = $('compass');
  const r = (dial.clientWidth / 2 - 10) || R;
  for (const el of compassLabels) {
    _cv.copy(COMPASS_AXES[el.getAttribute('data-axis')]).transformDirection(camera.matrixWorldInverse);
    // _cv.z > 0 means axis points toward camera (near side)
    el.style.transform = `translate(calc(-50% + ${(_cv.x * r).toFixed(1)}px), calc(-50% + ${(-_cv.y * r).toFixed(1)}px))`;
    el.classList.toggle('far', _cv.z < 0);
    el.style.zIndex = _cv.z >= 0 ? '2' : '1';
  }
}

// ---------- Render loop (on-demand) ----------
function requestRender() { needsRender = true; }
function renderOnce() {
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  updateCompass();
}
function animate() {
  requestAnimationFrame(animate);
  processHover();
  let animating = false;
  if (flyAnim) {
    animating = true;
    const now = performance.now();
    let t = (now - flyAnim.t0) / flyAnim.dur;
    if (t >= 1) t = 1;
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(flyAnim.fromPos, flyAnim.toPos, ease);
    controls.target.lerpVectors(flyAnim.fromTarget, flyAnim.toTarget, ease);
    if (t === 1) flyAnim = null;
  }
  // controls.update() returns true while damping/auto-rotate moves the camera.
  const moved = controls.update();
  if (needsRender || animating || moved || controls.autoRotate) {
    renderOnce();
    needsRender = false;
  }
}
animate();

// ---------- Phase 2: content, lesions, approaches, tours, quiz ----------
let structuresContent = null; // { byId: { "<bx_id>": {...} } }
async function loadStructuresContent() {
  try {
    const res = await fetch(CONTENT_URL);
    if (!res.ok) throw new Error(`structures-content.json HTTP ${res.status}`);
    structuresContent = await res.json();
  } catch (e) {
    console.warn('Educational content unavailable:', e);
    structuresContent = { byId: {} };
  }
  return structuresContent;
}
function contentFor(d) {
  if (!structuresContent || !structuresContent.byId || !d) return null;
  if (d.bxId !== undefined && d.bxId !== null && structuresContent.byId[String(d.bxId)]) {
    return structuresContent.byId[String(d.bxId)];
  }
  return null;
}
function findMesh(label, side) {
  const lab = String(label).trim().toLowerCase();
  return (
    meshes.find((m) => m.userData.brain.label.trim().toLowerCase() === lab && (!side || m.userData.brain.side === side)) ||
    meshes.find((m) => m.userData.brain.label.trim().toLowerCase() === lab) ||
    meshes.find((m) => m.userData.brain.label.trim().toLowerCase().includes(lab)) ||
    null
  );
}
function groupCenter(mesh) {
  const box = new THREE.Box3();
  for (const m of groupOf(mesh)) box.expandByObject(m);
  return { center: box.getCenter(new THREE.Vector3()), size: box.getSize(new THREE.Vector3()) };
}
function applyLayerPreset(preset) {
  if (!preset) return;
  for (const [cat, st] of Object.entries(preset)) {
    if (st.visible !== undefined) applyCategoryVisible(cat, st.visible);
    if (st.opacity !== undefined) applyCategoryOpacity(cat, st.opacity);
  }
}
function resetSceneState() {
  approachMarks.clear();
  clearLesionMarker();
  clearApproachCone();
  showAllStructures();
  for (const id of ['clip-axial-on', 'clip-coronal-on', 'clip-sagittal-on']) $(id).checked = false;
  for (const id of ['clip-axial', 'clip-coronal', 'clip-sagittal']) $(id).value = '100';
  applyClipFromUI();
  refreshEmissive();
  requestRender();
}
function lessonLinkButtons(el, sessions) {
  el.innerHTML = '';
  for (const s of sessions || []) {
    const a = document.createElement('a');
    a.href = LESSON_LINKS[s];
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = LESSON_TITLES[s];
    el.appendChild(a);
  }
  if (!el.children.length) el.innerHTML = '<span class="muted small">—</span>';
}

// Phase 3: OpenEvidence source link for lesion/approach panels (same pattern
// as the structure info panel's info-oe block).
function oeLink(wrapId, elId, url) {
  const wrap = $(wrapId);
  const el = $(elId);
  el.innerHTML = '';
  if (url) {
    wrap.hidden = false;
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Source: OpenEvidence';
    el.appendChild(a);
  } else {
    wrap.hidden = true;
  }
}

// --- Modes ---
let currentMode = 'anatomy';
function setMode(mode) {
  currentMode = mode;
  document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-mode') === mode));
  $('panel-lesions').hidden = mode !== 'lesions';
  $('panel-approaches').hidden = mode !== 'approaches';
  $('panel-tours').hidden = mode !== 'tours';
  $('panel-zones').hidden = mode !== 'zones';
  $('panel-quiz').hidden = mode !== 'quiz';
  if (mode === 'zones') showZoneMarkers();
  else hideZoneMarkers();
  if (mode !== 'quiz' && quizActive) stopQuiz();
  if (IS_MOBILE && mode !== 'anatomy') $('side').classList.add('open');
  setTimeout(resize, 50);
}
document.querySelectorAll('.mode-btn').forEach((b) => {
  b.addEventListener('click', () => setMode(b.getAttribute('data-mode')));
});

// --- Lesions ---
let lesionMarker = null; // first marker (kept for compatibility)
let lesionMarkers = []; // all markers (Phase 3: multi-marker lesions)
let lesionLabelObj = null;
let activeLesion = null;
function clearLesionMarker() {
  for (const mk of lesionMarkers) {
    scene.remove(mk);
    mk.geometry.dispose();
    mk.material.dispose();
  }
  lesionMarkers = [];
  lesionMarker = null;
  lesionLabelObj = null;
  activeLesion = null;
  const d = $('lesion-detail');
  if (d) d.hidden = true;
  document.querySelectorAll('#lesions-list button').forEach((b) => b.classList.remove('active'));
  requestRender();
}
function lesionMarkerPos(spec, fallbackRadius) {
  const anchor = findMesh(spec.anchor.label, spec.anchor.side);
  if (!anchor) return null;
  if (!anchor.visible) applyCategoryVisible(anchor.userData.brain.category, true);
  const { center, size } = groupCenter(anchor);
  const radius = spec.radius ?? fallbackRadius;
  const r = Math.max(size.x, size.y, size.z) * 0.5 + radius;
  const off = new THREE.Vector3(...(spec.offset || [0, 0.5, 0])).normalize().multiplyScalar(r * 0.55);
  return { pos: center.clone().add(off), radius };
}
function showLesion(lesion) {
  clearLesionMarker();
  approachMarks.clear();
  activeLesion = lesion;
  const specs = lesion.markers && lesion.markers.length ? lesion.markers : [lesion];
  let pos = null;
  for (const spec of specs) {
    const got = lesionMarkerPos(spec, lesion.radius);
    if (!got) continue;
    const geo = new THREE.SphereGeometry(got.radius, 32, 24);
    const mat = new THREE.MeshStandardMaterial({
      color: lesion.color, transparent: true, opacity: 0.55, roughness: 0.35, depthWrite: false,
    });
    const mk = new THREE.Mesh(geo, mat);
    mk.position.copy(got.pos);
    mk.renderOrder = 5;
    scene.add(mk);
    lesionMarkers.push(mk);
    if (!pos) pos = got.pos;
  }
  if (!lesionMarkers.length) return false;
  lesionMarker = lesionMarkers[0];
  const div = document.createElement('div');
  div.className = 'lesion-label';
  div.textContent = lesion.name;
  lesionLabelObj = new CSS2DObject(div);
  lesionLabelObj.position.set(0, lesion.radius * 1.25, 0);
  lesionMarker.add(lesionLabelObj);
  // Highlight neighboring structures (green) via approachMarks
  for (const name of lesion.neighbors) {
    const m = findMesh(name, lesion.anchor.side === 'median' ? null : lesion.anchor.side);
    if (m) for (const g of groupOf(m)) approachMarks.set(g, new THREE.Color(0x1a7f37));
  }
  refreshEmissive();
  // Panel
  $('lesion-detail').hidden = false;
  $('lesion-name').textContent = lesion.name;
  $('lesion-location').textContent = lesion.location;
  $('lesion-symptoms').textContent = lesion.symptoms;
  $('lesion-imaging').textContent = lesion.imaging;
  $('lesion-approach').textContent = lesion.approach;
  $('lesion-pearl').textContent = lesion.pearl;
  const apEl = $('lesion-approaches');
  apEl.innerHTML = '';
  for (const aid of lesion.approaches) {
    const ap = APPROACHES.find((a) => a.id === aid);
    if (!ap) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = ap.name;
    b.addEventListener('click', () => { setMode('approaches'); applyApproach(ap); });
    apEl.appendChild(b);
  }
  if (!apEl.children.length) apEl.innerHTML = '<span class="muted small">No preset (see approach text above).</span>';
  lessonLinkButtons($('lesion-lessons'), lesion.lessons);
  oeLink('lesion-oe-wrap', 'lesion-oe', lesion.oe_url);
  document.querySelectorAll('#lesions-list button').forEach((b) =>
    b.classList.toggle('active', b.getAttribute('data-lesion') === lesion.id));
  flyTo(pos.clone().add(new THREE.Vector3(lesion.radius * 4, lesion.radius * 2, lesion.radius * 4)), pos);
  requestRender();
  return true;
}
function buildLesionsUI() {
  const wrap = $('lesions-list');
  wrap.innerHTML = '';
  for (const lesion of LESIONS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-lesion', lesion.id);
    b.textContent = lesion.name;
    b.addEventListener('click', () => showLesion(lesion));
    wrap.appendChild(b);
  }
}
$('btn-lesion-clear').addEventListener('click', () => { clearLesionMarker(); approachMarks.clear(); refreshEmissive(); });

// --- Approaches ---
let activeApproach = null;
let approachCone = null;
function clearApproachCone() {
  if (approachCone) {
    scene.remove(approachCone);
    approachCone.geometry.dispose();
    approachCone.material.dispose();
    approachCone = null;
  }
  requestRender();
}
function buildApproachCone(ap) {
  clearApproachCone();
  if (!ap.cone || !ap.target || !ap.target.length) return false;
  const targetMesh = findMesh(ap.target[0], null);
  if (!targetMesh) return false;
  const { center } = groupCenter(targetMesh);
  const dir = new THREE.Vector3(...ap.cone.dir).normalize(); // target -> entry
  const len = ap.cone.length || 0.15;
  const geo = new THREE.ConeGeometry(ap.cone.radius || 0.04, len, 28, 1, true);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x111111, transparent: true, opacity: 0.14, roughness: 0.6,
    depthWrite: false, side: THREE.DoubleSide,
  });
  approachCone = new THREE.Mesh(geo, mat);
  // ConeGeometry apex is +Y; orient apex toward the target.
  approachCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate());
  approachCone.position.copy(center.clone().add(dir.clone().multiplyScalar(len / 2)));
  approachCone.renderOrder = 4;
  approachCone.userData.approachId = ap.id;
  scene.add(approachCone);
  requestRender();
  return true;
}
function applyApproach(ap) {
  activeApproach = ap;
  clearLesionMarker();
  approachMarks.clear();
  showAllStructures();
  applyLayerPreset(ap.layers);
  buildApproachCone(ap);
  for (const name of ap.target) {
    const m = findMesh(name, null);
    if (m) for (const g of groupOf(m)) approachMarks.set(g, new THREE.Color(0x1a7f37));
  }
  for (const name of ap.atRisk) {
    const m = findMesh(name, null);
    if (m) for (const g of groupOf(m)) approachMarks.set(g, new THREE.Color(0xb00020));
  }
  refreshEmissive();
  if (ap.view) setView(ap.view);
  $('approach-detail').hidden = false;
  $('approach-name').textContent = ap.name;
  $('approach-indication').textContent = ap.indication;
  $('approach-corridor').textContent = ap.corridor;
  $('approach-structures').textContent = `Target (green): ${ap.target.join(', ')}. At risk (red): ${ap.atRisk.join(', ')}. The transparent cone shows the surgical corridor from entry to target.`;
  const lesEl = $('approach-lesions');
  lesEl.innerHTML = '';
  for (const lid of ap.lesions) {
    const les = LESIONS.find((l) => l.id === lid);
    if (!les) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = les.name;
    b.addEventListener('click', () => { setMode('lesions'); showLesion(les); });
    lesEl.appendChild(b);
  }
  if (!lesEl.children.length) lesEl.innerHTML = '<span class="muted small">—</span>';
  lessonLinkButtons($('approach-lessons'), ap.lessons);
  oeLink('approach-oe-wrap', 'approach-oe', ap.oe_url);
  document.querySelectorAll('#approaches-list button').forEach((b) =>
    b.classList.toggle('active', b.getAttribute('data-approach') === ap.id));
  requestRender();
  return true;
}
function clearApproach() {
  activeApproach = null;
  clearApproachCone();
  approachMarks.clear();
  $('approach-detail').hidden = true;
  document.querySelectorAll('#approaches-list button').forEach((b) => b.classList.remove('active'));
  showAllStructures();
  refreshEmissive();
}
function buildApproachesUI() {
  const wrap = $('approaches-list');
  wrap.innerHTML = '';
  for (const ap of APPROACHES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-approach', ap.id);
    b.textContent = ap.name;
    b.addEventListener('click', () => applyApproach(ap));
    wrap.appendChild(b);
  }
}
$('btn-approach-clear').addEventListener('click', clearApproach);

// --- Guided tours ---
let activeTour = null;
let tourStep = 0;
function applyTourStep() {
  if (!activeTour) return;
  const step = activeTour.steps[tourStep];
  resetSceneState();
  $('tour-title').textContent = activeTour.title;
  $('tour-progress').textContent = `Step ${tourStep + 1} / ${activeTour.steps.length}`;
  $('tour-step-title').textContent = step.title;
  $('tour-step-text').textContent = step.text;
  $('btn-tour-prev').disabled = tourStep === 0;
  $('btn-tour-next').textContent = tourStep === activeTour.steps.length - 1 ? 'Finish ✓' : 'Next →';
  if (step.isolateCategory) isolateCategory(step.isolateCategory);
  if (step.layers) applyLayerPreset(step.layers);
  if (step.clip) {
    // Phase 3: optional clipping-plane preset per tour step (e.g. S2 coronal).
    const onEl = $(`clip-${step.clip.axis}-on`);
    const slEl = $(`clip-${step.clip.axis}`);
    if (onEl) onEl.checked = true;
    if (slEl) slEl.value = String(step.clip.pct ?? 55);
    applyClipFromUI();
  }
  if (step.view) setView(step.view);
  if (step.select) {
    const m = findMesh(step.select.label, step.select.side);
    if (m) {
      if (!m.visible) applyCategoryVisible(m.userData.brain.category, true);
      for (const g of groupOf(m)) g.visible = true;
      selectMesh(m, { fly: true });
    }
  } else {
    selectMesh(null);
  }
  requestRender();
}
function startTour(tour) {
  activeTour = tour;
  tourStep = 0;
  $('tour-bar').hidden = false;
  if (IS_MOBILE) $('side').classList.remove('open');
  applyTourStep();
}
function endTour() {
  activeTour = null;
  $('tour-bar').hidden = true;
  resetSceneState();
  selectMesh(null);
  $('btn-reset-view').click();
}
function tourNext() {
  if (!activeTour) return;
  if (tourStep >= activeTour.steps.length - 1) { endTour(); return; }
  tourStep += 1;
  applyTourStep();
}
function tourPrev() {
  if (!activeTour || tourStep === 0) return;
  tourStep -= 1;
  applyTourStep();
}
$('btn-tour-next').addEventListener('click', tourNext);
$('btn-tour-prev').addEventListener('click', tourPrev);
$('btn-tour-exit').addEventListener('click', endTour);
function buildToursUI() {
  const wrap = $('tours-list');
  wrap.innerHTML = '';
  for (const tour of TOURS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `▶ ${tour.title}`;
    b.addEventListener('click', () => startTour(tour));
    wrap.appendChild(b);
  }
}

// --- Phase 3: brainstem safe entry zones + DBS targets ---
let zoneMarkers = []; // [{mesh, zone}]
let dbsMarkers = []; // [{mesh, target}]
let dbsVisible = false;
function makePointMarker(pos, color, radius, labelText, labelClass) {
  const geo = new THREE.SphereGeometry(radius, 20, 16);
  const mat = new THREE.MeshStandardMaterial({
    color, transparent: true, opacity: 0.85, roughness: 0.35, depthWrite: false,
  });
  const mk = new THREE.Mesh(geo, mat);
  mk.position.copy(pos);
  mk.renderOrder = 6;
  const div = document.createElement('div');
  div.className = labelClass;
  div.textContent = labelText;
  const lab = new CSS2DObject(div);
  lab.position.set(0, radius * 1.6, 0);
  mk.add(lab);
  scene.add(mk);
  return mk;
}
function anchorWorldPos(anchorSpec, offset) {
  const m = findMesh(anchorSpec.label, anchorSpec.side);
  if (!m) return null;
  if (!m.visible) applyCategoryVisible(m.userData.brain.category, true);
  const { center } = groupCenter(m);
  return { pos: center.clone().add(new THREE.Vector3(...(offset || [0, 0, 0]))), mesh: m };
}
function buildZoneMarkers() {
  for (const z of ENTRY_ZONES) {
    const got = anchorWorldPos(z.anchor, z.offset);
    if (!got) continue;
    const mk = makePointMarker(got.pos, 0x137333, 0.006, z.name.split(' (')[0], 'zone-label');
    mk.userData.zoneId = z.id;
    mk.visible = false;
    zoneMarkers.push({ mesh: mk, zone: z });
  }
}
function buildDbsMarkers() {
  for (const t of DBS_TARGETS) {
    const got = anchorWorldPos(t.anchor, [0, 0.004, 0]);
    if (!got) continue;
    const mk = makePointMarker(got.pos, 0x111111, 0.006, t.id.toUpperCase(), 'dbs-label');
    mk.userData.dbsId = t.id;
    mk.visible = false;
    dbsMarkers.push({ mesh: mk, target: t });
  }
}
function showZoneMarkers() {
  if (!zoneMarkers.length) buildZoneMarkers();
  for (const z of zoneMarkers) z.mesh.visible = true;
  requestRender();
}
function hideZoneMarkers() {
  for (const z of zoneMarkers) z.mesh.visible = false;
  requestRender();
}
function showEntryZone(zone) {
  showZoneMarkers();
  $('zone-detail').hidden = false;
  $('zone-name').textContent = zone.name;
  $('zone-text').textContent = zone.detail;
  $('zone-avoid').textContent = zone.avoid;
  document.querySelectorAll('#zones-list button').forEach((b) =>
    b.classList.toggle('active', b.getAttribute('data-zone') === zone.id));
  const rec = zoneMarkers.find((z) => z.zone.id === zone.id);
  if (rec) {
    const p = rec.mesh.position.clone();
    flyTo(p.clone().add(new THREE.Vector3(0.09, 0.05, 0.09)), p);
  }
  requestRender();
  return true;
}
function buildZonesUI() {
  const wrap = $('zones-list');
  wrap.innerHTML = '';
  for (const zone of ENTRY_ZONES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-zone', zone.id);
    b.textContent = zone.name;
    b.addEventListener('click', () => showEntryZone(zone));
    wrap.appendChild(b);
  }
}
$('btn-zone-clear').addEventListener('click', () => {
  hideZoneMarkers();
  $('zone-detail').hidden = true;
  document.querySelectorAll('#zones-list button').forEach((b) => b.classList.remove('active'));
});
function showDbsTarget(target) {
  setDbsVisible(true);
  const chk = $('chk-dbs');
  if (chk) chk.checked = true;
  $('dbs-detail').hidden = false;
  $('dbs-name').textContent = target.name;
  $('dbs-text').textContent = target.detail;
  $('dbs-risk').textContent = target.risk;
  document.querySelectorAll('#dbs-list button').forEach((b) =>
    b.classList.toggle('active', b.getAttribute('data-dbs') === target.id));
  const rec = dbsMarkers.find((d) => d.target.id === target.id);
  if (rec) {
    const p = rec.mesh.position.clone();
    flyTo(p.clone().add(new THREE.Vector3(0.09, 0.05, 0.09)), p);
  }
  requestRender();
  return true;
}
function setDbsVisible(on) {
  dbsVisible = !!on;
  if (dbsVisible && !dbsMarkers.length) buildDbsMarkers();
  for (const d of dbsMarkers) d.mesh.visible = dbsVisible;
  if (!dbsVisible) $('dbs-detail').hidden = true;
  requestRender();
  return dbsVisible;
}
function buildDbsUI() {
  const wrap = $('dbs-list');
  wrap.innerHTML = '';
  for (const t of DBS_TARGETS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-dbs', t.id);
    b.textContent = t.name;
    b.addEventListener('click', () => showDbsTarget(t));
    wrap.appendChild(b);
  }
}
$('chk-dbs').addEventListener('change', (e) => setDbsVisible(e.target.checked));
function markerPickAt(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const cands = [
    ...zoneMarkers.filter((z) => z.mesh.visible).map((z) => z.mesh),
    ...dbsMarkers.filter((d) => d.mesh.visible).map((d) => d.mesh),
  ];
  if (!cands.length) return null;
  const hits = raycaster.intersectObjects(cands, false);
  return hits.length ? hits[0].object : null;
}

// --- Quiz ---
let quizActive = false;
let quizTarget = null; // representative mesh
let quizScore = 0;
let quizTotal = 0;
let quizAnswered = false;
let quizStreak = 0;
let quizBestStreak = 0;
let quizCategory = 'all';
const QUIZ_CATEGORIES = {
  all: null,
  vessels: ['arteries', 'veins_sinuses'],
  nerves: ['cranial_nerves'],
  tracts: ['tracts', 'white_matter'],
  deep: ['deep_grey', 'diencephalon', 'brainstem', 'ventricles'],
  cortex: ['cortex', 'cerebellum'],
};
function setQuizCategory(cat) {
  quizCategory = QUIZ_CATEGORIES.hasOwnProperty(cat) ? cat : 'all';
  const sel = $('quiz-category');
  if (sel) sel.value = quizCategory;
  if (quizActive) nextQuizQuestion();
  return quizCategory;
}
function quizPool() {
  const cats = QUIZ_CATEGORIES[quizCategory];
  const seen = new Set();
  const pool = [];
  for (const m of meshes) {
    const d = m.userData.brain;
    if (!m.visible) continue;
    // 'all' keeps the Phase 2 core-only pool; a category filter draws from
    // every visible structure in those categories (arteries / veins /
    // nerves / tracts are non-core in the manifest).
    if (!cats && !d.core) continue;
    if (cats && !cats.includes(d.category)) continue;
    const key = d.bxId !== undefined && d.bxId !== null ? `id:${d.bxId}` : `mesh:${m.uuid}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pool.push(m);
  }
  return pool;
}
function nextQuizQuestion() {
  const pool = quizPool();
  if (!pool.length) return;
  quizTarget = pool[Math.floor(Math.random() * pool.length)];
  quizAnswered = false;
  const d = quizTarget.userData.brain;
  $('quiz-target').textContent = d.side && d.side !== 'median' ? `${d.label} (${sideLabel(d.side)})` : d.label;
  $('quiz-feedback').textContent = '';
  $('quiz-feedback').className = 'quiz-feedback';
  selectMesh(null);
  requestRender();
}
function startQuiz() {
  quizActive = true;
  quizScore = 0;
  quizTotal = 0;
  quizStreak = 0;
  quizBestStreak = 0;
  $('quiz-score').textContent = 'Score 0 / 0';
  $('quiz-streak').textContent = 'Streak 0';
  $('quiz-bar').hidden = false;
  if (IS_MOBILE) $('side').classList.remove('open');
  nextQuizQuestion();
}
function stopQuiz() {
  quizActive = false;
  quizTarget = null;
  $('quiz-bar').hidden = true;
}
function quizPick(mesh) {
  if (!quizActive || quizAnswered || !quizTarget) return false;
  quizAnswered = true;
  quizTotal += 1;
  const correct = !!mesh && groupOf(mesh).includes(quizTarget) || (mesh && mesh.userData.brain.bxId === quizTarget.userData.brain.bxId);
  const fb = $('quiz-feedback');
  if (correct) {
    quizScore += 1;
    quizStreak += 1;
    if (quizStreak > quizBestStreak) quizBestStreak = quizStreak;
    fb.textContent = '✓ Correct!';
    fb.className = 'quiz-feedback ok';
    selectMesh(quizTarget);
  } else {
    quizStreak = 0;
    const d = quizTarget.userData.brain;
    const want = d.side && d.side !== 'median' ? `${d.label} (${sideLabel(d.side)})` : d.label;
    const got = mesh ? mesh.userData.brain.label : 'nothing';
    fb.textContent = `✕ That was ${got}. Correct: ${want} — highlighted now.`;
    fb.className = 'quiz-feedback bad';
    if (!quizTarget.visible) applyCategoryVisible(quizTarget.userData.brain.category, true);
    selectMesh(quizTarget, { fly: true });
  }
  $('quiz-score').textContent = `Score ${quizScore} / ${quizTotal}`;
  $('quiz-streak').textContent = `Streak ${quizStreak} · Best ${quizBestStreak}`;
  return true;
}
$('quiz-category').addEventListener('change', (e) => setQuizCategory(e.target.value));
$('btn-quiz-start').addEventListener('click', startQuiz);
$('btn-quiz-next').addEventListener('click', nextQuizQuestion);
$('btn-quiz-exit').addEventListener('click', stopQuiz);

// ---------- Boot ----------
(async function boot() {
  try {
    setProgress(2, 'Download — manifest…');
    await loadManifest();
    await loadStructuresContent();
    setProgress(10, 'Download — brain model…');
    const t0 = performance.now();
    const { gltf, optimized } = await loadModelWithFallback();
    const loadMs = Math.round(performance.now() - t0);
    setProgress(93, 'Build — preparing 437 structures…');
    const info = prepareModel(gltf);
    buildLayersUI();
    buildLesionsUI();
    buildApproachesUI();
    buildToursUI();
    buildZonesUI();
    buildDbsUI();
    applyClipFromUI();
    // Initial view: left lateral 3/4 framed on brain core
    camera.position.copy(
      viewCenter.clone().add(new THREE.Vector3(fitDistance * 0.72, fitDistance * 0.38, fitDistance * 0.85))
    );
    controls.target.copy(viewCenter);
    controls.update();
    resize();
    // Stats after first frames
    requestRender();
    setTimeout(() => {
      const tris = renderer.info.render.triangles;
      $('stats').textContent = `437 structures · ${info.count} meshes · ${tris.toLocaleString('en-US')} triangles · ${optimized ? 'optimized' : 'original'} model · loaded in ${(loadMs / 1000).toFixed(1)}s`;
    }, 1200);
    setProgress(100, 'Ready');
    loadingEl.classList.add('done');
    // Expose for automated checks
    window.__brainAtlas = {
      meshes, manifest, scene, camera, renderer, controls, selectMesh, flyToMesh, setView, loadMs, optimized,
      structuresContent, findMesh, showLesion, applyApproach, startTour, tourNext, tourPrev, endTour,
      startQuiz, stopQuiz, nextQuizQuestion, quizPick, setQuizCategory,
      showEntryZone, setDbsVisible, showDbsTarget, toggleMicroscope, setMode,
      getQuizState: () => ({ quizActive, quizScore, quizTotal, quizAnswered, quizStreak, quizBestStreak, quizCategory, target: quizTarget ? quizTarget.userData.brain : null }),
      getTourState: () => ({ active: !!activeTour, step: tourStep, title: activeTour ? activeTour.title : null }),
      getLesionState: () => ({ active: activeLesion ? activeLesion.id : null, markers: lesionMarkers.length }),
      getConeState: () => ({ present: !!approachCone, approachId: approachCone ? approachCone.userData.approachId : null }),
      getZoneState: () => ({ built: zoneMarkers.length, visible: zoneMarkers.filter((z) => z.mesh.visible).length, dbsBuilt: dbsMarkers.length, dbsVisible }),
      getMicroscopeState: () => ({ on: microscopeOn, fov: camera.fov }),
      LESIONS, APPROACHES, TOURS, ENTRY_ZONES, DBS_TARGETS,
    };
  } catch (err) {
    console.error(err);
    showError(`Could not load the brain model.\n${err && err.message ? err.message : err}`);
  }
})();
