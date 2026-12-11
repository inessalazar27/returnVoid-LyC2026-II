import * as THREE from 'three';
import { COLORS, EXPOSURE, FOG_DENSITY } from '../config.js';
import { registerObstacle } from '../sim/world-data.js';
import { hashNoise } from '../utils/rng.js';

/**
 * Crea el renderer y la escena principal.
 *
 * @param {HTMLCanvasElement} canvas
 * @returns {{ renderer: THREE.WebGLRenderer, scene: THREE.Scene }}
 */
export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = EXPOSURE.DEFAULT;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.SKY_FOG);
  scene.fog = new THREE.FogExp2(COLORS.SKY_FOG, FOG_DENSITY);

  return { renderer, scene };
}

/**
 * Crea un material estándar con los valores por defecto del simulador.
 *
 * @param {number} color
 * @param {THREE.MeshStandardMaterialParameters} [options]
 * @returns {THREE.MeshStandardMaterial}
 */
export function makeMaterial(color, options) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.7,
    envMapIntensity: 0.6,
    ...options,
  });
}

/**
 * Posiciona un objeto y lo añade a la escena.
 *
 * @param {THREE.Scene} scene
 * @param {THREE.Object3D} object
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @returns {THREE.Object3D}
 */
export function addToScene(scene, object, x, y, z) {
  object.position.set(x, y, z);
  scene.add(object);
  return object;
}

/**
 * Posiciona un objeto, lo añade a la escena y registra su obstáculo lógico.
 *
 * @param {THREE.Scene} scene
 * @param {THREE.Object3D} object
 * @param {number} x
 * @param {number} y
 * @param {number} radius
 * @param {number} height
 * @returns {THREE.Object3D}
 */
export function addObstacle(scene, object, x, y, radius, height) {
  object.position.set(x, 0, y);
  scene.add(object);
  registerObstacle(x, y, radius, height);
  return object;
}

/**
 * Crea una caja y la añade a un padre.
 *
 * @param {THREE.Object3D} parent
 * @param {number} width
 * @param {number} height
 * @param {number} depth
 * @param {number | THREE.Material} colorOrMaterial
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @returns {THREE.Mesh}
 */
export function createBox(parent, width, height, depth, colorOrMaterial, x, y, z) {
  const material = colorOrMaterial.isMaterial ? colorOrMaterial : makeMaterial(colorOrMaterial);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/**
 * Crea una esfera y la añade a un padre.
 *
 * @param {THREE.Object3D} parent
 * @param {number} radius
 * @param {number | THREE.Material} colorOrMaterial
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @returns {THREE.Mesh}
 */
export function createBall(parent, radius, colorOrMaterial, x, y, z) {
  const material = colorOrMaterial.isMaterial ? colorOrMaterial : makeMaterial(colorOrMaterial);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/**
 * Deforma ligeramente los vértices de una geometría.
 *
 * @param {THREE.BufferGeometry} geometry
 * @param {number} amount Deformación horizontal.
 * @param {number} [vertical] Deformación vertical.
 * @returns {THREE.BufferGeometry}
 */
export function jitterGeometry(geometry, amount, vertical = 0) {
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const random = hashNoise(x, y, z);
    position.setXYZ(
      i,
      x * (1 + random * amount),
      y + hashNoise(z, x, y) * vertical,
      z * (1 + random * amount),
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Crea el chequeo de compatibilidad de shaders del renderer.
 *
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Scene} scene
 * @returns {() => void}
 */
export function createSafeCheck(renderer, scene) {
  let checks = 0;

  return function safeCheck() {
    if (++checks !== 25) {
      return;
    }

    let bad = false;
    try {
      bad = (renderer.info.programs || []).some(
        (program) => program.diagnostics && program.diagnostics.runnable === false,
      );
    } catch (error) {
      bad = false;
    }

    if (!bad) {
      return;
    }

    scene.traverse((object) => {
      if (object.isMesh && object.material && object.material.isMeshStandardMaterial) {
        const material = object.material;
        object.material = new THREE.MeshLambertMaterial({
          color: material.color,
          map: material.map,
          vertexColors: material.vertexColors,
          emissive: material.emissive,
          emissiveIntensity: material.emissiveIntensity,
          flatShading: material.flatShading,
        });
      }
    });
  };
}
