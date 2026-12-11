import * as THREE from 'three';
import { COLORS, SHOW_TRAIL, SMOKE, SNOW, THRESHOLDS } from '../config.js';
import { on } from '../utils/bus.js';
import { makeCanvas } from '../utils/textures.js';
import { addToScene } from './renderer.js';
import { createGift } from './props/gift.js';

/**
 * Crea los efectos visuales: regalos, humo, nieve y estela.
 *
 * @param {{
 *   scene: THREE.Scene,
 *   glowTexture: THREE.CanvasTexture,
 * }} context
 * @returns {{
 *   createChimneySmoke: (x: number, y: number, z: number) => void,
 *   buildSnow: (rnd: () => number) => void,
 *   buildTrail: () => void,
 *   updateTrail: (state: { x: number, y: number, z: number, armed: boolean, moving: boolean }) => void,
 *   updateGifts: (dt: number) => void,
 *   updateSmoke: (dt: number) => void,
 *   updateSnow: (dt: number, time: number) => void,
 *   updateSnowPosition: (x: number, z: number) => void,
 *   reset: () => void,
 *   attachHouseSystem: (houseSystem: { setRingDelivered: (index: number) => void, resetRings: () => void }) => void,
 * }}
 */
export function createEffects({ scene, glowTexture }) {
  const gifts = [];
  const smoke = [];

  let snowGeometry;
  let snowPositions;
  let snowPoints;
  let snowCount = 0;

  let trailPositions;
  let trailGeometry;
  let trailCount = 0;

  let houseSystemRef = null;

  const createGiftDrop = (payload) => {
    const gift = createGift(0.6, 0.5, 0.6, COLORS.GIFT_GREEN, COLORS.SANTA_RED);
    addToScene(scene, gift, payload.x, payload.y, payload.z);
    gifts.push({ m: gift, v: 0 });
  };

  const createChimneySmoke = (x, y, z) => {
    const count = SMOKE.PUFFS;
    const positions = new Float32Array(count * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: COLORS.SMOKE_GRAY,
        map: glowTexture,
        size: SMOKE.SIZE,
        transparent: true,
        opacity: SMOKE.OPACITY,
        depthWrite: false,
      }),
    );
    points.frustumCulled = false;
    scene.add(points);
    smoke.push({
      g: geometry,
      a: positions,
      x,
      y,
      z,
      n: count,
      ph: Array.from({ length: count }, (_, index) => index / count),
    });
  };

  const buildSnow = (rnd) => {
    snowCount = SNOW.COUNT;
    snowPositions = new Float32Array(snowCount * 3);

    for (let i = 0; i < snowCount; i++) {
      snowPositions.set([
        (rnd() - 0.5) * SNOW.AREA,
        rnd() * SNOW.HEIGHT,
        (rnd() - 0.5) * SNOW.AREA,
      ], i * 3);
    }

    snowGeometry = new THREE.BufferGeometry();
    snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));

    const canvas = makeCanvas(32, 32, (ctx) => {
      const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      gradient.addColorStop(0, '#fff');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 32, 32);
    });

    snowPoints = new THREE.Points(
      snowGeometry,
      new THREE.PointsMaterial({
        map: new THREE.CanvasTexture(canvas),
        size: SNOW.SIZE,
        transparent: true,
        depthWrite: false,
      }),
    );
    snowPoints.frustumCulled = false;
    scene.add(snowPoints);
  };

  const buildTrail = () => {
    if (!SHOW_TRAIL) {
      return;
    }
    trailPositions = new Float32Array(THRESHOLDS.TRAIL_MAX_POINTS * 3);
    trailGeometry = new THREE.BufferGeometry();
    trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeometry.setDrawRange(0, 0);

    const trail = new THREE.Line(
      trailGeometry,
      new THREE.LineBasicMaterial({ color: COLORS.TRAIL_ORANGE, toneMapped: false }),
    );
    trail.frustumCulled = false;
    scene.add(trail);

    const glowPoints = new THREE.Points(
      trailGeometry,
      new THREE.PointsMaterial({
        color: COLORS.TRAIL_GLOW,
        map: glowTexture,
        size: 0.9,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    glowPoints.frustumCulled = false;
    scene.add(glowPoints);
  };

  const updateTrail = (state) => {
    if (!SHOW_TRAIL) {
      return;
    }
    if (state.armed && state.moving && trailCount < THRESHOLDS.TRAIL_MAX_POINTS) {
      trailPositions.set([state.x, state.z, state.y], trailCount * 3);
      trailGeometry.setDrawRange(0, ++trailCount);
      trailGeometry.attributes.position.needsUpdate = true;
    }
  };

  const updateGifts = (dt) => {
    gifts.forEach((gift) => {
      if (gift.m.position.y > 0.3) {
        gift.v += 9.8 * dt;
        gift.m.position.y = Math.max(0.3, gift.m.position.y - gift.v * dt);
        gift.m.rotation.y += dt * 2;
      }
    });
  };

  const updateSmoke = (dt) => {
    smoke.forEach((emitter) => {
      for (let i = 0; i < emitter.n; i++) {
        emitter.ph[i] = (emitter.ph[i] + dt * 0.12) % 1;
        const t = emitter.ph[i];
        emitter.a.set([
          emitter.x + Math.sin(t * 5 + i) * 0.3 + t * 2.5,
          emitter.y + t * 7,
          emitter.z + Math.cos(t * 4 + i) * 0.3,
        ], i * 3);
      }
      emitter.g.attributes.position.needsUpdate = true;
    });
  };

  const updateSnow = (dt, time) => {
    if (!snowGeometry) {
      return;
    }
    const positions = snowPositions;
    for (let i = 0; i < snowCount; i++) {
      const index = i * 3;
      positions[index + 1] -= (2 + (i % 5) * 0.4) * dt;
      positions[index] += Math.sin(time + i) * 0.4 * dt;
      if (positions[index + 1] < 0) {
        positions[index + 1] = SNOW.HEIGHT;
      }
    }
    snowGeometry.attributes.position.needsUpdate = true;
  };

  const updateSnowPosition = (x, z) => {
    if (snowPoints) {
      snowPoints.position.set(
        Math.round(x / SNOW.AREA) * SNOW.AREA,
        0,
        Math.round(z / SNOW.AREA) * SNOW.AREA,
      );
    }
  };

  const reset = () => {
    gifts.forEach((gift) => scene.remove(gift.m));
    gifts.length = 0;
    trailCount = 0;
    if (trailGeometry) {
      trailGeometry.setDrawRange(0, 0);
    }
    if (houseSystemRef) {
      houseSystemRef.resetRings();
    }
  };

  const attachHouseSystem = (houseSystem) => {
    houseSystemRef = houseSystem;
  };

  on('gift:dropped', createGiftDrop);
  on('house:delivered', ({ index }) => {
    if (houseSystemRef) {
      houseSystemRef.setRingDelivered(index);
    }
  });
  on('world:reset', reset);

  return {
    createChimneySmoke,
    buildSnow,
    buildTrail,
    updateTrail,
    updateGifts,
    updateSmoke,
    updateSnow,
    updateSnowPosition,
    reset,
    attachHouseSystem,
  };
}
