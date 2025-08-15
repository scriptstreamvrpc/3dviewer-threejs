import * as THREE from 'three';
import { canvas } from './config.js';

export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6f8fb);

export const camera = new THREE.PerspectiveCamera(60, 2, 0.1, 2000);
camera.position.set(2, 2, 4);

// Lights
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.0);
hemi.position.set(0, 1, 0);
scene.add(hemi);

const dir = new THREE.DirectionalLight(0xffffff, 1.0);
dir.position.set(5, 10, 7);
scene.add(dir);

export const grid = new THREE.GridHelper(50, 50);
grid.visible = false;
scene.add(grid);
