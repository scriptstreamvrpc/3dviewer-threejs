import { camera, renderer, scene } from './scene.js';
import { controls } from './controls.js';
import { loadModel } from './loader.js';
import { loadObjects } from './objects.js';
import { initObjectClickHandler } from './object-info.js';
import './form-ui.js';
import { createBlenderBackground } from './blender-background.js';
// Load model & objects
loadModel(controls, camera);
loadObjects();
initObjectClickHandler();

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
    // setelah renderer & scene siap:
    createBlenderBackground(scene, renderer, {
        topColor: 0x1b212a,
        bottomColor: 0x0e1116,
        gridSize: 1200,
        gridDivisions: 240,
        gridOpacity: 0.18,
        showAxis: true,   // kalau mau
        useFog: true,    // true kalau suka ada fade jauh
        addLights: false  // true kalau mau tambahan cahaya viewport
    });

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
