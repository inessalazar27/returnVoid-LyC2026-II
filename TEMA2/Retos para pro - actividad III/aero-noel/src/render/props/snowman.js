import * as THREE from 'three';
import { COLORS } from '../../config.js';
import {
  addObstacle,
  createBall,
  createBox,
  makeMaterial,
} from '../renderer.js';

/**
 * Crea el sistema de muñecos de nieve.
 *
 * @param {{
 *   scene: THREE.Scene,
 *   snowTextureSmall: THREE.CanvasTexture,
 * }} context
 * @returns {{ snowman: (x: number, y: number) => void }}
 */
export function createSnowmanSystem({ scene, snowTextureSmall }) {
  const snowMaterial = makeMaterial(COLORS.WHITE, {
    roughness: 0.95,
    map: snowTextureSmall,
  });
  const blackMaterial = makeMaterial(COLORS.BLACK, { roughness: 0.6 });
  const woodMaterial = makeMaterial(COLORS.TRUNK_BROWN, { roughness: 1 });

  const snowman = (x, y) => {
    const group = new THREE.Group();

    createBall(group, 1, snowMaterial, 0, 1, 0);
    createBall(group, 0.72, snowMaterial, 0, 2.45, 0);
    createBall(group, 0.5, snowMaterial, 0, 3.5, 0);

    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.62, 10),
      makeMaterial(COLORS.CARROT_ORANGE, { roughness: 0.6 }),
    );
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 3.5, 0.78);
    group.add(nose);

    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.12, 10, 24),
      makeMaterial(COLORS.SANTA_RED, { roughness: 0.9 }),
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 3.0;
    group.add(scarf);
    createBox(group, 0.18, 0.7, 0.06, makeMaterial(COLORS.SANTA_RED, { roughness: 0.9 }), 0.3, 2.65, 0.5);

    [-0.18, 0.18].forEach((eyeX) => {
      createBall(group, 0.07, blackMaterial, eyeX, 3.65, 0.44);
    });

    for (let i = -2; i <= 2; i++) {
      createBall(group, 0.04, blackMaterial, i * 0.1, 3.36 + i * i * 0.014, 0.46);
    }

    [[2.7, 0.69], [2.45, 0.72], [2.2, 0.69]].forEach(([buttonY, buttonZ]) => {
      createBall(group, 0.07, blackMaterial, 0, buttonY, buttonZ);
    });

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.05, 1.4, 6),
        woodMaterial,
      );
      arm.position.set(side * 1.05, 2.85, 0);
      arm.rotation.z = -side * 1.1;
      group.add(arm);
    });

    const hatBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.4, 0.55, 20),
      blackMaterial,
    );
    hatBody.position.y = 4.1;
    group.add(hatBody);

    const hatBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.06, 24),
      blackMaterial,
    );
    hatBrim.position.y = 3.85;
    group.add(hatBrim);

    const hatBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.395, 0.405, 0.12, 20),
      makeMaterial(COLORS.SANTA_RED, { roughness: 0.8 }),
    );
    hatBand.position.y = 3.98;
    group.add(hatBand);

    addObstacle(scene, group, x, y, 1.1, 4.4);
  };

  return { snowman };
}
