import * as THREE from 'three';
import { COLORS } from '../config.js';
import { makeCanvas } from '../utils/textures.js';
import {
  createBall,
  createBox,
  makeMaterial,
} from './renderer.js';
import { createGift } from './props/gift.js';

/**
 * Construye el dron con gorro de Santa y su sombra.
 *
 * @param {{
 *   scene: THREE.Scene,
 *   glowTexture: THREE.CanvasTexture,
 * }} context
 * @returns {{
 *   group: THREE.Group,
 *   inner: THREE.Group,
 *   update: (dt: number, time: number, state: object) => void,
 * }}
 */
export function createDrone({ scene, glowTexture }) {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  const redMaterial = makeMaterial(COLORS.SANTA_RED, {
    metalness: 0.45,
    roughness: 0.3,
    envMapIntensity: 1.2,
  });
  const carbonMaterial = makeMaterial(COLORS.CARBON, {
    metalness: 0.6,
    roughness: 0.45,
    envMapIntensity: 1,
  });
  const blades = [];
  const disks = [];
  group.add(inner);
  scene.add(group);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.78, 32, 16), redMaterial);
  body.scale.set(1, 0.5, 1);
  inner.add(body);

  createBox(inner, 0.9, 0.18, 0.7, carbonMaterial, 0, -0.3, 0);
  createBox(inner, 1.0, 0.05, 1.0, makeMaterial(COLORS.WINDOW_WHITE, { roughness: 0.4 }), 0, -0.14, 0);

  [Math.PI / 4, -Math.PI / 4].forEach((angle) => {
    createBox(inner, 3, 0.1, 0.16, carbonMaterial, 0, 0, 0).rotation.y = angle;
  });

  const clothMaterial = makeMaterial(COLORS.SANTA_RED, { roughness: 0.9 });
  const furMaterial = makeMaterial(COLORS.WHITE, { roughness: 1 });

  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 24), clothMaterial);
  hat.position.set(0, 0.62, -0.1);
  hat.rotation.x = -0.3;
  inner.add(hat);

  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.09, 10, 24), furMaterial);
  brim.rotation.x = Math.PI / 2;
  brim.position.y = 0.27;
  inner.add(brim);

  createBall(inner, 0.13, furMaterial, 0, 0.98, -0.27);

  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([signX, signZ]) => {
    const arm = new THREE.Group();
    arm.position.set(signX * 1.05, 0.12, signZ * 1.05);
    inner.add(arm);

    const motor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, 0.26, 16),
      makeMaterial(COLORS.GIFT_GREEN, {
        metalness: 0.5,
        roughness: 0.35,
        envMapIntensity: 1,
      }),
    );
    arm.add(motor);

    const rotor = new THREE.Group();
    rotor.position.y = 0.16;
    arm.add(rotor);
    createBall(rotor, 0.07, carbonMaterial, 0, 0.02, 0);
    createBox(rotor, 1.5, 0.02, 0.1, COLORS.WHITE, 0, 0, 0);
    createBox(rotor, 0.1, 0.02, 1.5, COLORS.SANTA_RED, 0, 0, 0);

    const disk = new THREE.Mesh(
      new THREE.CircleGeometry(0.78, 24),
      new THREE.MeshBasicMaterial({
        color: COLORS.WHITE,
        transparent: true,
        opacity: 0.12,
        side: 2,
      }),
    );
    disk.rotation.x = -Math.PI / 2;
    disk.position.y = 0.17;
    arm.add(disk);
    blades.push(rotor);
    disks.push(disk);

    const ledColor = signZ > 0
      ? (signX > 0 ? COLORS.DELIVERY_GREEN : COLORS.LIGHT_RED)
      : COLORS.WHITE;
    const ledGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture,
      color: ledColor,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }));
    ledGlow.scale.set(0.8, 0.8, 1);
    ledGlow.position.set(signX * 0.17, -0.05, signZ * 0.17);
    arm.add(ledGlow);

    createBall(
      arm,
      0.05,
      new THREE.MeshBasicMaterial({ color: ledColor, toneMapped: false }),
      signX * 0.17,
      -0.05,
      signZ * 0.17,
    );
  });

  [-1, 1].forEach((side) => {
    createBox(inner, 0.06, 0.06, 1.5, carbonMaterial, side * 0.6, -0.72, 0);
    [-0.5, 0.5].forEach((z) => {
      createBox(inner, 0.05, 0.42, 0.05, carbonMaterial, side * 0.6, -0.54, z);
    });
  });

  createBall(inner, 0.17, carbonMaterial, 0, -0.28, 0.5);
  createBall(
    inner,
    0.07,
    new THREE.MeshBasicMaterial({ color: COLORS.LED_BLUE, toneMapped: false }),
    0,
    -0.28,
    0.65,
  );

  createBox(inner, 0.03, 0.5, 0.03, carbonMaterial, -0.3, 0.3, -0.5);

  const nose = createBall(
    inner,
    0.16,
    new THREE.MeshBasicMaterial({ color: COLORS.LIGHT_RED, toneMapped: false }),
    0,
    0,
    0.68,
  );
  const noseLight = new THREE.PointLight(COLORS.NOSE_RED, 1.4, 16);
  nose.add(noseLight);

  const cargo = createGift(0.6, 0.5, 0.6, COLORS.GIFT_GREEN, COLORS.SANTA_RED);
  cargo.position.y = -0.5;
  inner.add(cargo);

  const shadowTexture = new THREE.CanvasTexture(makeCanvas(64, 64, (ctx) => {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(0,0,0,.9)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }));
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 24),
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  let rotorSpeed = 0;

  const update = (dt, time, state) => {
    rotorSpeed += ((state.armed ? 1 : 0) - rotorSpeed) * Math.min(1, dt * 3);
    blades.forEach((blade, index) => {
      blade.rotation.y += rotorSpeed * dt * (index % 2 ? -45 : 45);
    });
    disks.forEach((disk) => {
      disk.material.opacity = 0.03 + 0.17 * rotorSpeed;
    });

    group.position.set(
      state.x,
      state.z + 0.8 + (state.armed ? Math.sin(time * 3) * 0.06 : 0),
      state.y,
    );

    const speed = Math.hypot(state.vx, state.vy);
    if (speed > 0.1) {
      let delta = Math.atan2(state.vx, state.vy) - group.rotation.y;
      delta = Math.atan2(Math.sin(delta), Math.cos(delta));
      group.rotation.y += delta * Math.min(1, dt * 5);
    }

    inner.rotation.x += (speed * 0.045 - inner.rotation.x) * Math.min(1, dt * 6);
    cargo.visible = state.cargo > 0;
    noseLight.intensity = 1.2 + Math.sin(time * 6) * 0.4;

    shadow.position.set(state.x, 0.15, state.y);
    shadow.scale.setScalar(Math.max(0.4, 1.3 - state.z * 0.04));
  };

  return { group, inner, update };
}
