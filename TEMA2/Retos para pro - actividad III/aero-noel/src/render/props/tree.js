import * as THREE from 'three';
import {
  CHRISTMAS_LIGHT_COLORS,
  COLORS,
  TREE_LAYERS,
} from '../../config.js';
import { registerObstacle } from '../../sim/world-data.js';
import {
  addToScene,
  jitterGeometry,
  makeMaterial,
} from '../renderer.js';

/**
 * Crea el sistema de árboles navideños y sus luces instanciadas.
 *
 * @param {{
 *   scene: THREE.Scene,
 *   rnd: () => number,
 *   glowTexture: THREE.CanvasTexture,
 * }} context
 * @returns {{
 *   tree: (x: number, y: number, scale?: number, solid?: boolean) => THREE.Group,
 *   snapshotBulbCounts: () => number[],
 *   restoreBulbCounts: (counts: number[]) => void,
 *   buildLightInstances: () => THREE.MeshBasicMaterial[],
 *   updateLights: (time: number) => void,
 * }}
 */
export function createTreeSystem({ scene, rnd, glowTexture }) {
  const bulbBuckets = [[], [], [], []];

  const treeGreen = makeMaterial(COLORS.TREE_GREEN, { roughness: 0.9 });
  const snowWhite = makeMaterial(COLORS.SNOW_WHITE, { roughness: 0.9 });
  const trunkMaterial = makeMaterial(COLORS.TRUNK_BROWN, { roughness: 1 });

  const layerGeometries = TREE_LAYERS.map((layer) => [
    jitterGeometry(new THREE.ConeGeometry(layer.radius, layer.height, 28, 3), 0.1, 0.08),
    jitterGeometry(
      new THREE.ConeGeometry(layer.radius * 0.6, layer.height * 0.52, 28, 2),
      0.12,
      0.06,
    ),
  ]);

  const trunkGeometry = new THREE.CylinderGeometry(0.28, 0.42, 1.4, 10);
  const starMaterial = new THREE.MeshBasicMaterial({
    color: COLORS.STAR_YELLOW,
    toneMapped: false,
  });
  const starGeometry = new THREE.OctahedronGeometry(0.4);
  const starGlowMaterial = new THREE.SpriteMaterial({
    map: glowTexture,
    color: COLORS.STAR_YELLOW,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  let lightMaterials = [];

  const tree = (x, y, scale = 1, solid = false) => {
    const group = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = 0.7;
    group.add(trunk);

    TREE_LAYERS.forEach((layer, layerIndex) => {
      const cone = new THREE.Mesh(layerGeometries[layerIndex][0], treeGreen);
      cone.position.y = layer.y;
      group.add(cone);

      const snow = new THREE.Mesh(layerGeometries[layerIndex][1], snowWhite);
      snow.position.y = layer.y + layer.height * 0.24;
      group.add(snow);

      for (let k = 0; k < 5; k++) {
        const u = 0.12 + rnd() * 0.7;
        const radius = layer.radius * (1 - u) * 1.04;
        const angle = rnd() * 2 * Math.PI;
        bulbBuckets[(rnd() * 4) | 0].push(new THREE.Vector3(
          x + Math.cos(angle) * radius * scale,
          (layer.y - layer.height / 2 + u * layer.height) * scale,
          y + Math.sin(angle) * radius * scale,
        ));
      }
    });

    const star = new THREE.Mesh(starGeometry, starMaterial);
    star.position.y = 7.2;
    group.add(star);

    const glow = new THREE.Sprite(starGlowMaterial);
    glow.scale.set(2.2, 2.2, 1);
    glow.position.y = 7.2;
    group.add(glow);

    group.rotation.y = (x * 7.3 + y * 3.1) % 6.28;
    group.scale.setScalar(scale);

    if (solid) {
      registerObstacle(x, y, 1.7 * scale, 7.0 * scale);
    }

    return addToScene(scene, group, x, 0, y);
  };

  const pushBulb = (bucket, position) => {
    bulbBuckets[bucket].push(position);
  };

  const snapshotBulbCounts = () => bulbBuckets.map((bucket) => bucket.length);

  const restoreBulbCounts = (counts) => {
    bulbBuckets.forEach((bucket, index) => {
      bucket.length = counts[index];
    });
  };

  const buildLightInstances = () => {
    lightMaterials = CHRISTMAS_LIGHT_COLORS.map((color, index) => {
      const bucket = bulbBuckets[index];
      const instanced = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.14, 8, 6),
        new THREE.MeshBasicMaterial({ color, toneMapped: false }),
        bucket.length,
      );
      const dummy = new THREE.Object3D();

      bucket.forEach((position, itemIndex) => {
        dummy.position.copy(position);
        dummy.updateMatrix();
        instanced.setMatrixAt(itemIndex, dummy.matrix);
      });
      instanced.frustumCulled = false;
      scene.add(instanced);

      const positions = new Float32Array(bucket.length * 3);
      bucket.forEach((position, itemIndex) => {
        positions.set([position.x, position.y, position.z], itemIndex * 3);
      });
      const glowGeometry = new THREE.BufferGeometry();
      glowGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const glowMaterial = new THREE.PointsMaterial({
        color,
        map: glowTexture,
        size: 1.7,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      scene.add(new THREE.Points(glowGeometry, glowMaterial));

      const material = instanced.material;
      material.h = glowMaterial;
      return material;
    });

    return lightMaterials;
  };

  const updateLights = (time) => {
    lightMaterials.forEach((material, index) => {
      material.color
        .setHex(CHRISTMAS_LIGHT_COLORS[index])
        .multiplyScalar(0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time * 3 + index * 1.7)));
      material.h.color.copy(material.color);
    });
  };

  return {
    tree,
    pushBulb,
    snapshotBulbCounts,
    restoreBulbCounts,
    buildLightInstances,
    updateLights,
  };
}
