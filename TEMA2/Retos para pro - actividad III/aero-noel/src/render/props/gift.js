import * as THREE from 'three';
import { COLORS } from '../../config.js';
import { makeMaterial } from '../renderer.js';

/**
 * Construye un regalo con caja, lazo y cascabeles.
 *
 * @param {number} width
 * @param {number} height
 * @param {number} depth
 * @param {number} color
 * @param {number} [ribbonColor]
 * @returns {THREE.Group}
 */
export function createGift(width, height, depth, color, ribbonColor = COLORS.STAR_YELLOW) {
  const group = new THREE.Group();
  const ribbonMaterial = makeMaterial(ribbonColor, { roughness: 0.4, metalness: 0.2 });
  group.add(new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    makeMaterial(color, { roughness: 0.55 }),
  ));

  [
    [width + 0.04, height + 0.04, depth * 0.18],
    [width * 0.18, height + 0.04, depth + 0.04],
  ].forEach((size) => {
    group.add(new THREE.Mesh(new THREE.BoxGeometry(...size), ribbonMaterial));
  });

  const bellWidth = Math.min(width, depth) * 0.22;
  [1, -1].forEach((side) => {
    const bell = new THREE.Mesh(
      new THREE.TorusGeometry(bellWidth, bellWidth * 0.28, 8, 16),
      ribbonMaterial,
    );
    bell.position.set(side * bellWidth * 0.8, height / 2 + bellWidth * 0.5, 0);
    bell.rotation.z = side * 0.7;
    group.add(bell);
  });

  group.children.forEach((child) => {
    child.castShadow = true;
  });

  return group;
}
