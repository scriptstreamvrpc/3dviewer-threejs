import * as THREE from 'three';
import { camera, renderer, scene } from './scene.js';

export function initObjectClickHandler() {
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    renderer.domElement.addEventListener('click', (event) => {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);

        const intersects = raycaster.intersectObjects(scene.children, true);
        if (intersects.length > 0) {
            const clickedObject = intersects[0].object;
            if (clickedObject.userData && clickedObject.userData.title) {
                updateInfoPanel(clickedObject.userData);
            }
        }
    });
}

function updateInfoPanel(data) {
    const panel = document.getElementById('objectInfoPanel');
    if (!panel) return;

    panel.innerHTML = `
        <h3>${data.title}</h3>
        <p><strong>Layer:</strong> ${data.layer}</p>
        <p>${data.description}</p>
        ${data.link ? `<a href="${data.link}" target="_blank" style="color:#4da3ff;">More Info</a>` : ''}
    `;

    panel.classList.add('visible');
}
