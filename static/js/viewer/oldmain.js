import { camera, renderer, scene } from './scene.js';
import { controls } from './controls.js';
import { loadModel } from './loader.js';
import { loadObjects } from './objects.js';
import './form-ui.js';

// Load model & objects
loadModel(controls, camera);
loadObjects();

import { initViewer } from './viewer.js';
import { setPanMode, setRotateMode, zoomIn, zoomOut } from './controls.js';

document.addEventListener('DOMContentLoaded', () => {
    initViewer();

    const toolbar = document.getElementById('toolbar');
    const buttons = toolbar.querySelectorAll('button');

    function activateMode(buttonId, callback) {
        // Aktifkan panel toolbar
        toolbar.classList.add('active');

        // Reset tombol aktif
        buttons.forEach(btn => btn.classList.remove('active'));

        // Tandai tombol aktif
        const btn = document.getElementById(buttonId);
        btn.classList.add('active');

        // Jalankan fungsi mode
        callback();
    }

    document.getElementById('btnPan').addEventListener('click', () => {
        activateMode('btnPan', setPanMode);
    });

    document.getElementById('btnRotate').addEventListener('click', () => {
        activateMode('btnRotate', setRotateMode);
    });

    document.getElementById('btnZoomIn').addEventListener('click', () => {
        zoomIn();
    });

    document.getElementById('btnZoomOut').addEventListener('click', () => {
        zoomOut();
    });
});

// Resize & animate
function onResize() {
  const rect = renderer.domElement.getBoundingClientRect();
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
