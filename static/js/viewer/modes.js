// modes.js
export let currentMode = 'normal';

export function setMode(mode, controls, transformControls, lastSelected) {
  currentMode = mode;
  console.log(`Mode: ${mode}`);

  controls.enableRotate = false;
  controls.enablePan = false;
  transformControls.detach();

  switch (mode) {
    case 'normal':
      controls.enableRotate = true;
      break;
    case 'rotate':
      controls.enableRotate = true;
      controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      break;
    case 'move':
      transformControls.setMode('translate');
      if (lastSelected) transformControls.attach(lastSelected);
      break;
    case 'pan':
      controls.enablePan = true;
      controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
      break;
  }
}

export function getCurrentMode() {
  return currentMode;
}
