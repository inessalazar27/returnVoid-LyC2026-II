import * as THREE from 'three';
import { COLORS } from '../config.js';
import { MOUNTAINS, MOUNTAIN_BASE_Y } from '../sim/mountain-data.js';
import { PATHS } from '../sim/world-data.js';
import { hashNoise } from '../utils/rng.js';
import { makeCanvas } from '../utils/textures.js';
import {
  addToScene,
  jitterGeometry,
  makeMaterial,
} from './renderer.js';

/**
 * Crea el terreno, las dunas, las rocas, el helipuerto y la dispersión de rocas.
 *
 * @param {{
 *   scene: THREE.Scene,
 *   rnd: () => number,
 *   snowTexture: THREE.CanvasTexture,
 *   snowTextureSmall: THREE.CanvasTexture,
 * }} context
 * @returns {{
 *   buildGround: () => THREE.Mesh,
 *   buildDunes: () => void,
 *   buildRocks: () => void,
 *   buildScatterRocks: () => void,
 *   buildHeliport: () => void,
 *   getGround: () => THREE.Mesh | undefined,
 * }}
 */
export function createTerrain({ scene, rnd, snowTexture, snowTextureSmall }) {
  let ground;

  const buildGround = () => {
    const geometry = new THREE.PlaneGeometry(1000, 1000, 200, 200);
    geometry.rotateX(-Math.PI / 2);
    const position = geometry.attributes.position;

    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const radius = Math.hypot(x, z);
      const factor = Math.min(1, Math.max(0, (radius - 150) / 110));
      position.setY(
        i,
        factor * factor * (
          3
          + Math.sin(x * 0.045) * Math.cos(z * 0.04) * 3
          + Math.sin(x * 0.11 + z * 0.09) * 1.2
        ),
      );
    }

    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const noise = Math.sin(x * 0.05) * Math.cos(z * 0.043) * 0.5
        + Math.sin(x * 0.13 + z * 0.11) * 0.3
        + hashNoise(x, 0, z) * 0.25;
      const value = 0.93 + noise * 0.07;
      colors.set([value * 0.96, value * 0.99, value * 1.04], i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeVertexNormals();

    ground = new THREE.Mesh(geometry, makeMaterial(COLORS.GROUND_BLUE, {
      roughness: 0.9,
      map: snowTexture,
      bumpMap: snowTexture,
      bumpScale: 0.8,
      vertexColors: true,
    }));
    ground.userData.far = 1;
    scene.add(ground);
    return ground;
  };

  const buildDunes = () => {
    const material = makeMaterial(COLORS.SNOW_WHITE, {
      roughness: 0.95,
      map: snowTextureSmall,
    });

    for (let i = 0; i < 30; i++) {
      const angle = rnd() * 2 * Math.PI;
      const radius = 55 + rnd() * 180;
      const dune = addToScene(
        scene,
        new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material),
        Math.cos(angle) * radius,
        0,
        Math.sin(angle) * radius,
      );
      dune.scale.set(8 + rnd() * 10, 2 + rnd() * 3, 8 + rnd() * 10);
      dune.userData.far = 1;
    }
  };

  const buildRocks = () => {
    const rock = new THREE.Color(COLORS.ROCK_BLUE);
    const snow = new THREE.Color(COLORS.WHITE);
    const material = makeMaterial(COLORS.WHITE, {
      vertexColors: true,
      flatShading: true,
      roughness: 1,
      envMapIntensity: 0.3,
    });

    for (const mountain of MOUNTAINS) {
      const geometry = jitterGeometry(
        new THREE.ConeGeometry(mountain.radius, mountain.height, 9, 8),
        0.4,
        3,
      );
      const position = geometry.attributes.position;
      const colors = new Float32Array(position.count * 3);

      for (let j = 0; j < position.count; j++) {
        const t = (position.getY(j) + 35) / 70
          + hashNoise(position.getX(j), position.getY(j) * 0.3, position.getZ(j)) * 0.22;
        const color = t > 0.52
          ? snow
          : rock.clone().lerp(snow, Math.max(0, t - 0.3) * 0.35);
        colors.set([color.r, color.g, color.b], j * 3);
      }

      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const mesh = addToScene(
        scene,
        new THREE.Mesh(geometry, material),
        mountain.x,
        MOUNTAIN_BASE_Y,
        mountain.z,
      );
      mesh.scale.set(1 + rnd(), 1 + rnd() * 0.8, 1 + rnd());
      mesh.rotation.y = mountain.angle * 3;
      mesh.userData.far = 1;
    }
  };

  const buildScatterRocks = () => {
    const keep = [
      [0, 0, 9],
      [30, 20, 13],
      [-20, 25, 13],
      [12, 0, 4],
      [54, 0, 4],
      [-8, -12, 4],
      [26, 0, 4],
      [42, 0, 4],
      [-14, -26, 3],
      [-26, 10, 3],
      [14, -30, 3],
    ];

    const segmentDistance = (px, py, ax, ay, bx, by) => {
      const dx = bx - ax;
      const dy = by - ay;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(px - ax - t * dx, py - ay - t * dy);
    };

    const isFree = (x, y) => keep.every(
      (item) => Math.hypot(x - item[0], y - item[1]) > item[2],
    ) && PATHS.every(
      (path) => segmentDistance(x, y, path[0], path[1], path[2], path[3]) > 4,
    );

    const rockGeometry = jitterGeometry(new THREE.IcosahedronGeometry(1, 1), 0.5, 0.2);

    const scatter = (material, count, minScale, maxScale, heightFactor) => {
      const mesh = new THREE.InstancedMesh(rockGeometry, material, count);
      const dummy = new THREE.Object3D();
      let placed = 0;
      let attempts = 0;

      while (placed < count && attempts++ < 4000) {
        const angle = rnd() * 2 * Math.PI;
        const radius = 12 + rnd() * 95;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (!isFree(x, y)) {
          continue;
        }
        const scale = minScale + rnd() * (maxScale - minScale);
        dummy.position.set(x, scale * heightFactor * 0.3, y);
        dummy.scale.set(scale, scale * heightFactor, scale * (0.8 + rnd() * 0.4));
        dummy.rotation.y = rnd() * 6.28;
        dummy.updateMatrix();
        mesh.setMatrixAt(placed++, dummy.matrix);
      }

      mesh.count = placed;
      mesh.frustumCulled = false;
      scene.add(mesh);
    };

    scatter(makeMaterial(COLORS.ROCK_SNOW, { roughness: 0.95, map: snowTextureSmall }), 55, 0.6, 1.6, 0.6);
    scatter(makeMaterial(COLORS.ROCK_GRAY, { roughness: 1, flatShading: true }), 28, 0.35, 1, 0.75);
  };

  const buildHeliport = () => {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.3, 3.4, 0.12, 48),
      makeMaterial(COLORS.HELIPAD_BLUE, { roughness: 0.8 }),
    );
    addToScene(scene, pad, 0, 0.06, 0);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 3, 40),
      new THREE.MeshBasicMaterial({ color: COLORS.HELIPAD_RED, toneMapped: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    addToScene(scene, ring, 0, 0.126, 0);

    const helipadTexture = new THREE.CanvasTexture(makeCanvas(256, 256, (ctx, width) => {
      ctx.fillStyle = '#fdfdff';
      ctx.fillRect(0, 0, width, width);
      ctx.fillStyle = '#d62839';
      ctx.font = 'bold 170px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', 128, 138);
    }));

    const circle = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 40),
      makeMaterial(COLORS.WHITE, { map: helipadTexture, roughness: 0.6 }),
    );
    circle.rotation.x = -Math.PI / 2;
    addToScene(scene, circle, 0, 0.125, 0);

    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * 2 * Math.PI;
      addToScene(
        scene,
        new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 8, 6),
          new THREE.MeshBasicMaterial({
            color: i % 2 ? COLORS.WHITE : COLORS.LIGHT_RED,
            toneMapped: false,
          }),
        ),
        Math.cos(angle) * 3.15,
        0.16,
        Math.sin(angle) * 3.15,
      );
    }
  };

  return {
    buildGround,
    buildDunes,
    buildRocks,
    buildScatterRocks,
    buildHeliport,
    getGround: () => ground,
  };
}
