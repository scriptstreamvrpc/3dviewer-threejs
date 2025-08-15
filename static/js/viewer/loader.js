import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import * as THREE from 'three';
import { scene } from './scene.js';
import { modelName } from './config.js';
import { addDummySphere } from './objects.js';
export let modelRoot = null;
export let selectableMeshes = [];

export function fitToObject(obj, camera, controls) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3()).length();
  const center = box.getCenter(new THREE.Vector3());

  controls.reset();
  obj.position.sub(center);

  camera.near = Math.max(0.01, size / 100);
  camera.far = size * 100;
  camera.updateProjectionMatrix();

  camera.position.copy(center).add(new THREE.Vector3(size / 2, size / 5, size / 2));
  controls.target.copy(center);
}

function attachDummyObjectsToModel(model) {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  const scaleFactor = Math.max(size.x, size.y, size.z) * 0.1;

  // Titik atas model
  const topPosition = new THREE.Vector3(center.x, box.max.y, center.z);

  // Sphere dummy
  const sphereGeometry = new THREE.SphereGeometry(scaleFactor / 2, 32, 32);
  const sphereMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
  const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
  sphere.position.copy(topPosition).add(new THREE.Vector3(0, scaleFactor / 2, 0));
  sphere.userData = {
    title: "Red Sphere",
    layer: "3D Marker",
    description: "Sphere attached to top of the model.",
    link: "https://example.com/sphere"
  };
  scene.add(sphere);
  selectableMeshes.push(sphere);

  // Cube dummy di kanan
  const boxGeometry = new THREE.BoxGeometry(scaleFactor, scaleFactor, scaleFactor);
  const boxMaterial = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
  const cube = new THREE.Mesh(boxGeometry, boxMaterial);
  cube.position.set(box.max.x + scaleFactor / 2, center.y, center.z);
  cube.userData = {
    title: "Green Box",
    layer: "3D Marker",
    description: "Cube attached to the right side of the model.",
    link: "https://example.com/box"
  };
  scene.add(cube);
  selectableMeshes.push(cube);
}

export function loadModel(controls, camera) {
  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
  loader.setDRACOLoader(dracoLoader);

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
    fitToObject(modelRoot, camera, controls);

    // Tambah dummy sphere besar
    addDummySphere();

  }, undefined, (err) => {
    console.error("GLB load error", err);
  });
}
