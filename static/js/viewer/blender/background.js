// blender-background.js
import * as THREE from 'three';

/**
 * Buat background ala Blender:
 * - Sky gradient gelap (sky-dome)
 * - Grid ground semi transparan
 * - Optional axis helper
 * - Optional fog lembut
 * - Optional vignette overlay (via CSS terpisah)
 *
 * @param {THREE.Scene} scene
 * @param {THREE.WebGLRenderer} renderer
 * @param {Object} opts
 *  - topColor: 0x20232a
 *  - bottomColor: 0x0f1115
 *  - gridSize: 1000
 *  - gridDivisions: 200
 *  - gridOpacity: 0.15
 *  - showAxis: true/false
 *  - useFog: true/false
 *  - clearColor: 0x0b0d11
 *  - addLights: true/false
 */
export function createBlenderBackground(scene, renderer, opts = {}) {
  const {
    topColor = 0x1c2128,
    bottomColor = 0x0e1116,
    gridSize = 1000,
    gridDivisions = 200,
    gridOpacity = 0.18,
    showAxis = false,
    useFog = false,
    clearColor = 0x0b0d11,
    addLights = false,
  } = opts;

  // 1) renderer clear color mirip tema Blender (gelap kebiruan)
  renderer.setClearColor(clearColor, 1);

  // 2) Sky gradient (sky-dome) — sphere besar dibalik
  const skyGeo = new THREE.SphereGeometry(5000, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(topColor) },
      bottomColor: { value: new THREE.Color(bottomColor) },
      offset: { value: 20.0 },     // geser transisi
      exponent: { value: 0.7 }     // kekuatan gradasi
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos + vec3(0.0, offset, 0.0)).y;
        float t = pow(max(h, 0.0), exponent);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.name = 'BlenderSkyDome';
  scene.add(sky);

  // 3) Grid ground halus semi-transparan
  const grid = new THREE.GridHelper(gridSize, gridDivisions, 0x7f8ea3, 0x3a4757);
  grid.material.transparent = true;
  grid.material.opacity = gridOpacity;
  grid.position.y = 0; // di ground
  grid.name = 'BlenderGrid';
  scene.add(grid);

  // 4) Axis helper (opsional)
  if (showAxis) {
    const axis = new THREE.AxesHelper(2);
    axis.renderOrder = 9999;
    axis.depthTest = false;
    axis.name = 'BlenderAxis';
    scene.add(axis);
  }

  // 5) Fog lembut (opsional): bikin jauh jadi sedikit kabur
  if (useFog) {
    scene.fog = new THREE.FogExp2(0x0e1116, 0.0012);
  }

  // 6) Lights lembut (opsional) — Blender viewport biasanya punya pencahayaan datar
  if (addLights) {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x303030, 0.6);
    const dir = new THREE.DirectionalLight(0xffffff, 0.6);
    dir.position.set(5, 10, 7);
    scene.add(hemi, dir);
  }

  // 7) (Opsional) Vignette overlay via CSS — aktifkan di HTML:
  // <div id="blenderVignette"></div>
  // Lihat file CSS: blender-view.css

  // helper untuk update sky jika perlu dipindah (jarang perlu karena BackSide sphere)
  return {
    sky,
    grid,
    dispose() {
      skyGeo.dispose();
      skyMat.dispose();
      scene.remove(sky, grid);
    }
  };
}
