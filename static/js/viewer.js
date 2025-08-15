import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

// config
const modelName = window.viewerConfig.modelName;
const apiBase = `/api/objects/${encodeURIComponent(modelName)}`;

const canvas = document.getElementById('c');
const popup = document.getElementById('popup');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);

// Scene (keep original light background)
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6f8fb);

const camera = new THREE.PerspectiveCamera(60, 2, 0.1, 2000);
camera.position.set(2, 2, 4);

// Orbit controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enableRotate = true;  // default rotate camera
controls.enablePan = false;

// Transform controls (for moving/rotating selected mesh)
const transformControls = new TransformControls(camera, renderer.domElement);
scene.add(transformControls);
transformControls.addEventListener('dragging-changed', (event) => {
  controls.enabled = !event.value;
  // change cursor while dragging transform
  if (event.value) {
    renderer.domElement.style.cursor = 'grabbing';
  } else {
    renderer.domElement.style.cursor = currentCursorForMode();
  }
});

// Lights
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.0);
hemi.position.set(0, 1, 0);
scene.add(hemi);

const dir = new THREE.DirectionalLight(0xffffff, 1.0);
dir.position.set(5, 10, 7);
scene.add(dir);

const grid = new THREE.GridHelper(50, 50);
grid.visible = false;
scene.add(grid);

// Loader + draco
const loader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
loader.setDRACOLoader(dracoLoader);

// keep reference to loaded model meshes so selection works
let modelRoot = null;
let selectableMeshes = []; // meshes inside the loaded model (excluded UI/annotation meshes)

loader.load(`/uploads/${encodeURIComponent(modelName)}`, (gltf) => {
  modelRoot = gltf.scene;
  selectableMeshes = [];
  modelRoot.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = true;
      n.receiveShadow = true;
      selectableMeshes.push(n);
    }
  });
  scene.add(modelRoot);
  fitToObject(modelRoot);
}, undefined, (err) => {
  console.error("GLB load error", err);
});

// --- existing annotation/objects logic (kept from original) ---
const objectsGroup = new THREE.Group();
objectsGroup.name = 'AnnotationsRoot';
scene.add(objectsGroup);

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let placing = false; // togglePlace controls this later

// UI elements (assume they exist in DOM)
const togglePlaceBtn = document.getElementById('togglePlace');
const shapeTypeEl = document.getElementById('shapeType');
const layerNameEl = document.getElementById('layerName');
const titleEl = document.getElementById('title');
const descEl = document.getElementById('description');
const linkEl = document.getElementById('link');
const layersUI = document.getElementById('layers');

// toggle placement button (original behavior)
if (togglePlaceBtn) {
  togglePlaceBtn.addEventListener('click', () => {
    placing = !placing;
    togglePlaceBtn.textContent = `Placement: ${placing ? 'ON' : 'OFF'}`;
    togglePlaceBtn.classList.toggle('active', placing);
    // When toggling placement off, restore cursor according to mode
    renderer.domElement.style.cursor = placing ? 'crosshair' : currentCursorForMode();
  });
}

// load annotation objects from API (original)
async function loadObjects() {
  try {
    const res = await fetch(apiBase);
    if (!res.ok) throw new Error('Failed to load objects');
    const arr = await res.json();
    for (const o of arr) addObjectToScene(o);
    rebuildLayerToggles();
  } catch (e) {
    console.warn('loadObjects', e);
  }
}
loadObjects();

function buildMeshByType(type, color = 0x2196f3) {
  let geom;
  if (type === 'sphere') geom = new THREE.SphereGeometry(0.1, 24, 16);
  else if (type === 'box') geom = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  else if (type === 'cylinder') geom = new THREE.CylinderGeometry(0.1, 0.1, 0.2, 24);
  else geom = new THREE.SphereGeometry(0.1, 24, 16);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1 });
  return new THREE.Mesh(geom, mat);
}

function addObjectToScene(data) {
  const mesh = buildMeshByType(data.type || 'sphere');
  mesh.position.fromArray(data.position || [0,0,0]);
  if (data.rotation) mesh.rotation.set(...data.rotation);
  if (data.scale) mesh.scale.fromArray(data.scale);
  mesh.userData = { ...data };
  mesh.name = `obj_${data.id}`;
  const layerIndex = (hashString((data.layer||'default')) % 31) + 1;
  mesh.layers.set(layerIndex);
  mesh.userData._layerIndex = layerIndex;
  objectsGroup.add(mesh);
}

function worldPointFromClick(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);

  // don't intersect annotation objects when placing - interact with model meshes
  const targets = [];
  if (modelRoot) {
    modelRoot.traverse(o => { if (o.isMesh) targets.push(o); });
  }
  const hits = raycaster.intersectObjects(targets, true);
  if (hits.length > 0) return hits[0].point;
  return null;
}

// popup show/hide (adapted to Tailwind classes)
function showPopup(data) {
  popup.innerHTML = `
    <div class="space-y-1">
      <strong class="text-sm">${escapeHtml(data.title || 'Object')}</strong><br/>
      <small class="text-xs text-gray-400">Layer: ${escapeHtml(data.layer || 'default')}</small>
      <p class="text-sm text-gray-800">${escapeHtml(data.description || '')}</p>
      ${data.link ? `<p><a class="text-indigo-600 hover:text-indigo-500 underline" href="${encodeURI(data.link)}" target="_blank" rel="noopener">Open detail</a></p>` : ''}
    </div>
  `;
  popup.classList.remove('hidden');
}
function hidePopup() { popup.classList.add('hidden'); }

// layer toggles (keeps original behavior)
function rebuildLayerToggles() {
  const names = new Set();
  objectsGroup.children.forEach(m => names.add(m.userData.layer || 'default'));
  layersUI.innerHTML = '';
  names.forEach(name => {
    const idx = (hashString(name) % 31) + 1;
    const id = `layer-${idx}-${name.replace(/\s+/g,'_')}`;
    const label = document.createElement('label');
    label.className = 'inline-flex items-center gap-2 rounded-full bg-gray-200/10 px-2.5 py-1 text-xs text-gray-800 border border-gray-300 hover:bg-gray-100/20';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = id;
    input.checked = true;
    input.addEventListener('change', () => {
      setLayerVisible(idx, input.checked);
    });
    label.appendChild(input);
    label.appendChild(document.createTextNode(' ' + name));
    layersUI.appendChild(label);
  });
}
function setLayerVisible(layerIndex, visible) {
  objectsGroup.children.forEach(m => {
    if (m.userData._layerIndex === layerIndex) m.visible = visible;
  });
}

function hashString(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h<<5)-h) + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}
function escapeHtml(str) {
  return (str || '').replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

//mode status

// === Resize / render loop ===
function onResize() {
  const rect = canvas.getBoundingClientRect();
  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
  renderer.setSize(rect.width, rect.height, false);
}
window.addEventListener('resize', onResize);
onResize();

function animate() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

// Fit camera to object (kept original behavior but corrected math)
function fitToObject(obj) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3()).length();
  const center = box.getCenter(new THREE.Vector3());

  controls.reset();
  // translate object so center is at origin (we keep object local transform stable)
  obj.position.sub(center);

  camera.near = Math.max(0.01, size / 100);
  camera.far = size * 100;
  camera.updateProjectionMatrix();

  camera.position.copy(center);
  camera.position.x += size / 2.0;
  camera.position.y += size / 5.0;
  camera.position.z += size / 2.0;
  controls.target.copy(center);
}

// ----------------------
// Selection & interaction
// ----------------------
let selectedObject = null;
let lastSelected = null;
let isPointerDown = false;

// prepare selection for annotation clicks on canvas (original click handler kept)
renderer.domElement.addEventListener('click', async (e) => {
  // First: placement mode (existing)
  if (placing) {
    const p = worldPointFromClick(e);
    if (!p) return;
    const payload = {
      type: shapeTypeEl.value,
      layer: (layerNameEl.value || 'default').trim(),
      title: titleEl.value || 'Untitled',
      description: descEl.value || '',
      link: linkEl.value || '',
      position: [p.x, p.y, p.z],
      rotation: [0,0,0],
      scale: [1,1,1]
    };
    const res = await fetch(apiBase, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload)});
    const created = await res.json();
    payload.id = created.id;
    addObjectToScene(payload);
    rebuildLayerToggles();
    return;
  }

  // Otherwise, standard object popup click (annotations)
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(objectsGroup.children, true);
  if (hits.length) {
    showPopup(hits[0].object.userData);
  } else {
    hidePopup();
  }
});

// pointerdown/up to handle selection for transform and pan cursor states
renderer.domElement.addEventListener('pointerdown', (e) => {
  isPointerDown = true;
  if (currentMode === 'panCamera') {
    renderer.domElement.style.cursor = 'grabbing';
  }
  // Selection for model meshes (attach transformControls if in object mode)
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);

  // try select model meshes (not annotation group)
  const hits = raycaster.intersectObjects(selectableMeshes, true);
  if (hits.length > 0) {
    const picked = hits[0].object;
    selectedObject = picked;
    lastSelected = picked;
    // attach if user was in object-translate or object-rotate mode
    if (currentMode === 'objectTranslate' || currentMode === 'objectRotate') {
      transformControls.attach(selectedObject);
    }
  }
});

renderer.domElement.addEventListener('pointerup', (e) => {
  isPointerDown = false;
  // restore cursor for pan mode
  if (currentMode === 'panCamera') renderer.domElement.style.cursor = 'grab';
  // if transformControls is not dragging set cursor based on mode
  if (!transformControls.dragging) renderer.domElement.style.cursor = currentCursorForMode();
});

// helper to compute cursor style string based on current mode
function currentCursorForMode() {
  if (currentMode === 'panCamera') return 'grab';
  if (currentMode === 'rotateCamera') return 'move';
  if (currentMode === 'objectTranslate') return 'grab';
  if (currentMode === 'objectRotate') return rotateCursorValue;
  return 'auto';
}

// rotate cursor (data-uri svg); fallback to 'crosshair' by appending at end
const rotateCursorValue = 'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\'><path fill=\'white\' d=\'M12 6V3L8 7l4 4V8c2.76 0 5 2.24 5 5a5 5 0 0 1-10 0H4a8 8 0 1 0 8-8z\'/></svg>") 12 12, crosshair';

// ----------------------
// Modes & UI buttons
// ----------------------
const btnMove = document.getElementById('btnMove');     // object translate (move object)
const btnPan = document.getElementById('btnPan');       // camera pan (left-drag)
const btnRotate = document.getElementById('btnRotate'); // object rotate (transform rotate) OR camera rotate when no object
const btnZoomIn = document.getElementById('btnZoomIn');
const btnZoomOut = document.getElementById('btnZoomOut');

let currentMode = 'rotateCamera'; // default

function setMode(mode) {
  currentMode = mode;
  // reset button classes
  [btnMove, btnPan, btnRotate].forEach(b => { if (b) b.classList.remove('ring-2','ring-indigo-400'); });

  if (mode === 'rotateCamera') {
    // camera rotates with left drag
    controls.enableRotate = true;
    controls.enablePan = false;
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    renderer.domElement.style.cursor = currentCursorForMode();
    transformControls.detach();
    if (btnRotate) btnRotate.classList.add('ring-2','ring-indigo-400');
  } else if (mode === 'panCamera') {
    // camera pans with left drag
    controls.enablePan = true;
    controls.enableRotate = false;
    controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    renderer.domElement.style.cursor = currentCursorForMode();
    transformControls.detach();
    if (btnPan) btnPan.classList.add('ring-2','ring-indigo-400');
  } else if (mode === 'objectTranslate') {
    // transform controls translate mode
    controls.enableRotate = false;
    controls.enablePan = false;
    transformControls.setMode('translate');
    renderer.domElement.style.cursor = currentCursorForMode();
    if (lastSelected) transformControls.attach(lastSelected);
    if (btnMove) btnMove.classList.add('ring-2','ring-indigo-400');
  } else if (mode === 'objectRotate') {
    // transform controls rotate mode
    controls.enableRotate = false;
    controls.enablePan = false;
    transformControls.setMode('rotate');
    renderer.domElement.style.cursor = currentCursorForMode();
    if (lastSelected) transformControls.attach(lastSelected);
    if (btnRotate) btnRotate.classList.add('ring-2','ring-indigo-400');
  }
}

// wire up buttons (safeguard if element missing)
if (btnMove) {
  btnMove.addEventListener('click', () => setMode('objectTranslate'));
}
if (btnPan) {
  btnPan.addEventListener('click', () => setMode('panCamera'));
}
if (btnRotate) {
  btnRotate.addEventListener('click', () => {
    // if an object is selected, rotate object; otherwise switch camera rotate
    if (lastSelected) setMode('objectRotate');
    else setMode('rotateCamera');
  });
}
if (btnZoomIn) {
  btnZoomIn.addEventListener('click', () => {
    camera.position.addScaledVector(camera.getWorldDirection(new THREE.Vector3()), -0.5);
  });
}
if (btnZoomOut) {
  btnZoomOut.addEventListener('click', () => {
    camera.position.addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 0.5);
  });
}
// === Mode Move (Pan) & Rotate ===
btnMove.addEventListener('click', () => {
  controls.enablePan = true;
  controls.enableRotate = false;
  controls.mouseButtons.LEFT = THREE.MOUSE.PAN; // kiri mouse untuk pan
  btnMove.classList.add('ring-2', 'ring-indigo-400');
  btnRotate.classList.remove('ring-2', 'ring-indigo-400');
});

btnRotate.addEventListener('click', () => {
  controls.enableRotate = true;
  controls.enablePan = false;
  controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE; // kiri mouse untuk rotate
  btnRotate.classList.add('ring-2', 'ring-indigo-400');
  btnMove.classList.remove('ring-2', 'ring-indigo-400');
});

// === View Presets ===
function setCameraView(direction) {
  const target = controls.target.clone();
  const distance = camera.position.distanceTo(target);

  switch (direction) {
    case 'front':
      camera.position.set(target.x, target.y, target.z + distance);
      break;
    case 'back':
      camera.position.set(target.x, target.y, target.z - distance);
      break;
    case 'top':
      camera.position.set(target.x, target.y + distance, target.z);
      break;
    case 'bottom':
      camera.position.set(target.x, target.y - distance, target.z);
      break;
    case 'left':
      camera.position.set(target.x - distance, target.y, target.z);
      break;
    case 'right':
      camera.position.set(target.x + distance, target.y, target.z);
      break;
  }
  camera.lookAt(target);
  controls.update();
}

document.getElementById('viewFront').addEventListener('click', () => setCameraView('front'));
document.getElementById('viewBack').addEventListener('click', () => setCameraView('back'));
document.getElementById('viewTop').addEventListener('click', () => setCameraView('top'));
document.getElementById('viewBottom').addEventListener('click', () => setCameraView('bottom'));
document.getElementById('viewLeft').addEventListener('click', () => setCameraView('left'));
document.getElementById('viewRight').addEventListener('click', () => setCameraView('right'));


// initialize default mode
setMode('rotateCamera');
