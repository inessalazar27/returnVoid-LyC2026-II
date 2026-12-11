import * as THREE from 'three';
import { CAMERA, EXPOSURE } from '../config.js';

/**
 * Crea la cámara en perspectiva del simulador.
 *
 * @returns {THREE.PerspectiveCamera}
 */
export function createCamera() {
  return new THREE.PerspectiveCamera(CAMERA.FOV, 1, CAMERA.NEAR, CAMERA.FAR);
}

/**
 * Crea el controlador orbital de cámara.
 *
 * @param {{
 *   renderer: THREE.WebGLRenderer,
 *   camera: THREE.PerspectiveCamera,
 *   getState: () => { x: number, y: number, z: number },
 * }} context
 * @returns {{
 *   update: (dt: number) => void,
 *   toggleFollow: () => void,
 *   getTarget: () => { x: number, y: number, z: number },
 * }}
 */
export function createCameraController({ renderer, camera, getState }) {
  const orbit = {
    th: CAMERA.THETA,
    ph: CAMERA.PHI,
    r: CAMERA.FOLLOW_RADIUS,
    x: 0,
    y: 0,
    z: 0,
  };

  let follow = true;
  let dragging = false;
  let exposureIndex = 0;

  const toggleFollow = () => {
    follow = !follow;
    orbit.r = follow ? CAMERA.FOLLOW_RADIUS : CAMERA.FREE_RADIUS;
  };

  window.addEventListener('pointerdown', (event) => {
    dragging = event.target.id === 'c';
  });
  window.addEventListener('pointerup', () => {
    dragging = false;
  });
  window.addEventListener('pointermove', (event) => {
    if (dragging) {
      orbit.th -= event.movementX * 0.005;
      orbit.ph = Math.min(CAMERA.MAX_PHI, Math.max(CAMERA.MIN_PHI, orbit.ph - event.movementY * 0.005));
    }
  });
  window.addEventListener('wheel', (event) => {
    if (event.target.id === 'c') {
      orbit.r = Math.min(
        CAMERA.MAX_RADIUS,
        Math.max(CAMERA.MIN_RADIUS, orbit.r * (1 + Math.sign(event.deltaY) * CAMERA.ZOOM_STEP)),
      );
    }
  });
  window.addEventListener('keydown', (event) => {
    if (event.target.tagName === 'TEXTAREA' || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === 'l' || event.key === 'L') {
      exposureIndex = (exposureIndex + 1) % EXPOSURE.VALUES.length;
      renderer.toneMappingExposure = EXPOSURE.VALUES[exposureIndex];
    }
  });

  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();

  const update = (dt) => {
    const state = getState();
    const targetX = follow ? state.x : CAMERA.FREE_TARGET_X;
    const targetY = follow ? state.z + 1 : CAMERA.FREE_TARGET_Y;
    const targetZ = follow ? state.y : CAMERA.FREE_TARGET_Z;
    const smoothing = Math.min(1, dt * CAMERA.FOLLOW_SMOOTHING);

    orbit.x += (targetX - orbit.x) * smoothing;
    orbit.y += (targetY - orbit.y) * smoothing;
    orbit.z += (targetZ - orbit.z) * smoothing;

    camera.position.set(
      orbit.x + orbit.r * Math.sin(orbit.ph) * Math.sin(orbit.th),
      orbit.y + orbit.r * Math.cos(orbit.ph),
      orbit.z + orbit.r * Math.sin(orbit.ph) * Math.cos(orbit.th),
    );
    camera.lookAt(orbit.x, orbit.y, orbit.z);
  };

  return {
    update,
    toggleFollow,
    getTarget: () => orbit,
  };
}
