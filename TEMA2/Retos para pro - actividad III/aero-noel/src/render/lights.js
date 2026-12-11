import * as THREE from 'three';
import { COLORS } from '../config.js';

/**
 * Añade las luces del escenario y devuelve el seguidor de sombras.
 *
 * @param {THREE.Scene} scene
 * @returns {{ shadowFollow: (drone: THREE.Object3D) => void }}
 */
export function createLights(scene) {
  scene.add(
    new THREE.HemisphereLight(COLORS.HEMI_SKY, COLORS.HEMI_GROUND, 0.95),
    new THREE.AmbientLight(COLORS.WHITE, 0.12),
  );

  const moon = new THREE.DirectionalLight(COLORS.MOON_LIGHT, 1.7);
  const shadowOffset = new THREE.Vector3(110, 62, -20);
  moon.position.copy(shadowOffset);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, {
    left: -75,
    right: 75,
    top: 75,
    bottom: -75,
    near: 10,
    far: 400,
  });
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.08;
  scene.add(moon, moon.target);

  const rim = new THREE.DirectionalLight(COLORS.RIM_LIGHT, 0.35);
  rim.position.set(-60, 30, 40);
  scene.add(rim);

  const shadowFollow = (drone) => {
    const grid = 10;
    const x = Math.round(drone.position.x / grid) * grid;
    const z = Math.round(drone.position.z / grid) * grid;
    moon.target.position.set(x, 0, z);
    moon.position.set(x + shadowOffset.x, shadowOffset.y, z + shadowOffset.z);
    moon.target.updateMatrixWorld();
  };

  return { shadowFollow };
}
