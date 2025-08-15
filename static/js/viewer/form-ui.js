import { scene, camera, renderer } from './main.js';
import { addObjectAtPosition } from './objects.js';

let placementMode = false;

// Ambil elemen form
const shapeTypeEl = document.getElementById('shapeType');
const layerNameEl = document.getElementById('layerName');
const titleEl = document.getElementById('title');
const descriptionEl = document.getElementById('description');
const linkEl = document.getElementById('link');
const togglePlaceBtn = document.getElementById('togglePlace');

// Toggle placement mode
togglePlaceBtn.addEventListener('click', () => {
    placementMode = !placementMode;
    togglePlaceBtn.textContent = `Placement: ${placementMode ? 'ON' : 'OFF'}`;
    togglePlaceBtn.classList.toggle('bg-red-600', placementMode);
    togglePlaceBtn.classList.toggle('bg-indigo-600/90', !placementMode);
});

// Event klik di viewer
renderer.domElement.addEventListener('click', (event) => {
    if (!placementMode) return;

    // Hit detection untuk posisi klik di 3D
    const mouse = new THREE.Vector2();
    mouse.x = (event.clientX / renderer.domElement.clientWidth) * 2 - 1;
    mouse.y = -(event.clientY / renderer.domElement.clientHeight) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    // Cek objek yang ada di scene
    const intersects = raycaster.intersectObjects(scene.children, true);

    if (intersects.length > 0) {
        const point = intersects[0].point;

        // Tambah object 3D
        addObjectAtPosition(
            shapeTypeEl.value,
            point,
            {
                layer: layerNameEl.value || 'default',
                title: titleEl.value,
                description: descriptionEl.value,
                link: linkEl.value
            }
        );

        // Matikan mode placement setelah menambahkan
        placementMode = false;
        togglePlaceBtn.textContent = 'Placement: OFF';
        togglePlaceBtn.classList.remove('bg-red-600');
        togglePlaceBtn.classList.add('bg-indigo-600/90');
    }
});
