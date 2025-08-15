// main.js
import { scene, camera, renderer, initLights } from './scene.js';
import { initControls } from './controls.js';
import { loadModel, fitToObject } from './loader.js';
import { setMode } from './modes.js';
import { setCameraView } from './views.js';

initLights();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const { controls, transformControls } = initControls(camera, renderer.domElement, scene);
let lastSelected = null;

// Load model
loadModel('/uploads/futuristic_building.glb', scene, (root) => {
  fitToObject(camera, controls, root);
});

// Mode buttons
document.getElementById('btnNormal').addEventListener('click', () => setMode('normal', controls, transformControls, lastSelected));
document.getElementById('btnRotate').addEventListener('click', () => setMode('rotate', controls, transformControls, lastSelected));
document.getElementById('btnMove').addEventListener('click', () => setMode('move', controls, transformControls, lastSelected));
document.getElementById('btnPan').addEventListener('click', () => setMode('pan', controls, transformControls, lastSelected));

// View preset buttons
document.getElementById('viewFront').addEventListener('click', () => setCameraView(camera, controls, 'front'));
document.getElementById('viewBack').addEventListener('click', () => setCameraView(camera, controls, 'back'));
document.getElementById('viewTop').addEventListener('click', () => setCameraView(camera, controls, 'top'));
document.getElementById('viewBottom').addEventListener('click', () => setCameraView(camera, controls, 'bottom'));
document.getElementById('viewLeft').addEventListener('click', () => setCameraView(camera, controls, 'left'));
document.getElementById('viewRight').addEventListener('click', () => setCameraView(camera, controls, 'right'));

// Loop render
function animate() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
