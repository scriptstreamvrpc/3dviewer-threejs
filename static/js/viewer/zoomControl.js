// zoomControls.js
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export function createZoomControls(camera, renderer) {
    const controls = new OrbitControls(camera, renderer.domElement);

    controls.enableDamping = true; // membuat gerakan smooth
    controls.dampingFactor = 0.05;

    controls.enablePan = true;
    controls.screenSpacePanning = false;

    controls.minDistance = 1; // jarak minimum zoom
    controls.maxDistance = 200; // jarak maksimum zoom

    // Sensitivitas zoom
    controls.zoomSpeed = 0.5; 

    // Listener untuk update saat animasi
    function updateControls() {
        controls.update();
        requestAnimationFrame(updateControls);
    }
    updateControls();

    return controls;
}
