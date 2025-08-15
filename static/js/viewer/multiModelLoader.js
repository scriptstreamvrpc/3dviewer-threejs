import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { scene } from './scene.js';

export const loadedModels = [];

function loadSingleModel(path, position = [0, 0, 0], scale = [1, 1, 1], rotation = [0, 0, 0]) {
    return new Promise((resolve, reject) => {
        const loader = new GLTFLoader();
        const dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
        loader.setDRACOLoader(dracoLoader);

        loader.load(path, (gltf) => {
            const model = gltf.scene;
            model.position.set(...position);
            model.scale.set(...scale);
            model.rotation.set(...rotation);
            scene.add(model);
            loadedModels.push(model);
            resolve(model);
        }, undefined, (err) => {
            console.error("Error loading model:", err);
            reject(err);
        });
    });
}

/**
 * Load multiple GLB models into the scene
 * @param {Array} modelsList - Array of objects { path, position, scale, rotation }
 */
export async function loadMultipleModels(modelsList) {
    for (let modelData of modelsList) {
        await loadSingleModel(
            modelData.path,
            modelData.position || [0, 0, 0],
            modelData.scale || [1, 1, 1],
            modelData.rotation || [0, 0, 0]
        );
    }
}

// Example dummy call if you want auto-load on startup
export function loadDummyModels() {
    const dummyList = [
        {
            path: '/uploads/model1.glb',
            position: [0, 0, 0],
            scale: [1, 1, 1]
        },
        {
            path: '/uploads/model2.glb',
            position: [5, 0, 0],
            scale: [0.5, 0.5, 0.5]
        }
    ];
    loadMultipleModels(dummyList);
}
