// objects.js
import * as THREE from 'three';
import { scene } from './scene.js';

export const objectsGroup = new THREE.Group();
objectsGroup.name = 'AnnotationsRoot';
scene.add(objectsGroup);

export function addDummySphere(targetObject) {
    // Hitung bounding box model
    const bbox = new THREE.Box3().setFromObject(targetObject);
    const size = new THREE.Vector3();
    bbox.getSize(size);
    const center = new THREE.Vector3();
    bbox.getCenter(center);

    // Tentukan radius sphere = 10% dari dimensi terbesar model
    const maxDim = Math.max(size.x, size.y, size.z);
    const radius = maxDim * 0.1;

    const geom = new THREE.SphereGeometry(radius, 32, 16);
    const mat = new THREE.MeshStandardMaterial({ color: 0xff0000 });
    const sphere = new THREE.Mesh(geom, mat);

    // Posisi sphere di atas model
    sphere.position.set(center.x, bbox.max.y + radius, center.z);

    sphere.userData = {
        title: "Big Dummy Sphere",
        description: "Sphere dummy mengikuti ukuran model",
        link: "https://example.com/big-sphere"
    };

    objectsGroup.add(sphere);

    console.log(`Dummy sphere ditambahkan dengan radius ${radius.toFixed(2)}`);
}
