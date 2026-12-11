import * as THREE from 'three';
import { COLORS } from '../../config.js';
import {
  addPath,
  HOUSES,
  registerHouse,
} from '../../sim/world-data.js';
import { makeCanvas, makeTexture } from '../../utils/textures.js';
import {
  addToScene,
  createBall,
  createBox,
  makeMaterial,
} from '../renderer.js';

/**
 * Crea el sistema de casas, caminos y anillos de entrega.
 *
 * @param {{
 *   scene: THREE.Scene,
 *   wallTexture: THREE.CanvasTexture,
 *   glowTexture: THREE.CanvasTexture,
 *   pushBulb: (bucket: number, position: THREE.Vector3) => void,
 *   createChimneySmoke: (x: number, y: number, z: number) => void,
 * }} context
 * @returns {{
 *   buildHouse: (x: number, y: number) => void,
 *   buildPaths: () => void,
 *   updateRings: (time: number) => void,
 *   setRingDelivered: (index: number) => void,
 *   resetRings: () => void,
 * }}
 */
export function createHouseSystem({
  scene,
  wallTexture,
  glowTexture,
  pushBulb,
  createChimneySmoke,
}) {
  const rings = [];

  const buildHouse = (x, y) => {
    const group = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.6, 4.4, 48),
      new THREE.MeshBasicMaterial({
        color: COLORS.DELIVERY_GREEN,
        transparent: true,
        opacity: 0.85,
        toneMapped: false,
      }),
    );

    createBox(group, 8, 5, 6, makeMaterial(COLORS.WHITE, {
      map: wallTexture,
      roughness: 0.85,
    }), 0, 2.5, 0);
    createBox(group, 8.3, 0.5, 6.3, makeMaterial(COLORS.FOUNDATION_GRAY, { roughness: 1 }), 0, 0.25, 0);

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-3.7, 0);
    roofShape.lineTo(3.7, 0);
    roofShape.lineTo(0, 3.5);
    roofShape.closePath();
    const roofGeometry = new THREE.ExtrudeGeometry(roofShape, { depth: 9, bevelEnabled: false });
    roofGeometry.translate(0, 0, -4.5);
    roofGeometry.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(roofGeometry, makeMaterial(COLORS.ROOF_BROWN, { roughness: 0.9 }));
    roof.position.y = 5;
    group.add(roof);

    const snowShape = new THREE.Shape();
    snowShape.moveTo(-3.75, 0.1);
    snowShape.lineTo(3.75, 0.1);
    snowShape.lineTo(0, 3.6);
    snowShape.closePath();
    const snowGeometry = new THREE.ExtrudeGeometry(snowShape, {
      depth: 9,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.12,
      bevelSegments: 2,
    });
    snowGeometry.translate(0, 0, -4.5);
    snowGeometry.rotateY(Math.PI / 2);
    const snowRoof = new THREE.Mesh(snowGeometry, makeMaterial(COLORS.SNOW_TRIM, { roughness: 0.9 }));
    snowRoof.position.y = 5;
    group.add(snowRoof);

    createBox(group, 1, 4, 1, makeMaterial(COLORS.CHIMNEY_BROWN, { roughness: 0.9 }), 2, 7.2, -1);
    createBox(group, 1.25, 0.28, 1.25, makeMaterial(COLORS.SNOW_TRIM, { roughness: 0.9 }), 2, 9.3, -1);

    createBox(group, 1.7, 2.7, 0.1, makeMaterial(COLORS.WINDOW_WHITE, { roughness: 0.6 }), 0, 1.35, 3.02);
    createBox(group, 1.5, 2.5, 0.12, makeMaterial(COLORS.DOOR_GREEN, { roughness: 0.6 }), 0, 1.25, 3.07);
    createBall(group, 0.07, makeMaterial(COLORS.STAR_YELLOW, { metalness: 0.8, roughness: 0.3 }), 0.5, 1.2, 3.17);

    const windowMaterial = makeMaterial(COLORS.WINDOW_LIGHT, {
      emissive: COLORS.WINDOW_EMISSIVE,
      emissiveIntensity: 1.5,
      roughness: 0.4,
    });
    const frameMaterial = makeMaterial(COLORS.WINDOW_FRAME, { roughness: 0.6 });

    [-2.5, 2.5].forEach((windowX) => {
      createBox(group, 1.8, 1.8, 0.1, frameMaterial, windowX, 3, 3.03);
      createBox(group, 1.4, 1.4, 0.1, windowMaterial, windowX, 3, 3.08);
      createBox(group, 0.07, 1.4, 0.06, frameMaterial, windowX, 3, 3.14);
      createBox(group, 1.4, 0.07, 0.06, frameMaterial, windowX, 3, 3.14);
      createBox(group, 2, 0.12, 0.3, frameMaterial, windowX, 2.05, 3.18);

      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(4, 4),
        new THREE.MeshBasicMaterial({
          map: glowTexture,
          color: COLORS.WINDOW_GLOW,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        }),
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(windowX, 0.08, 5.6);
      group.add(glow);
    });

    const porchLight = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture,
      color: COLORS.LAMP_GLOW,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }));
    porchLight.scale.set(1.8, 1.8, 1);
    porchLight.position.set(1.3, 3.4, 3.4);
    group.add(porchLight);
    createBall(
      group,
      0.1,
      new THREE.MeshBasicMaterial({ color: COLORS.LAMP_CORE, toneMapped: false }),
      1.3,
      3.4,
      3.3,
    );

    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.12, 10, 24),
      makeMaterial(COLORS.TREE_GREEN, { roughness: 0.9 }),
    );
    wreath.position.set(0, 3.2, 3.17);
    group.add(wreath);

    const bow = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.035, 8, 12),
      makeMaterial(COLORS.SANTA_RED),
    );
    bow.position.set(0, 2.78, 3.25);
    group.add(bow);

    group.rotation.y = Math.atan2(-x, -y);
    addToScene(scene, group, x, 0, y);
    group.updateMatrixWorld();

    for (let i = -4; i <= 4; i++) {
      pushBulb(Math.abs(i) % 4, group.localToWorld(new THREE.Vector3(i * 0.95, 4.95, 3.72)));
    }

    const chimney = group.localToWorld(new THREE.Vector3(2, 9.5, -1));
    createChimneySmoke(chimney.x, chimney.y, chimney.z);

    const light = new THREE.PointLight(COLORS.WINDOW_LIGHT, 1.4, 26);
    light.position.set(x, 4, y);
    scene.add(light);

    ring.rotation.x = -Math.PI / 2;
    addToScene(scene, ring, x, 0.06, y);
    rings.push(ring);
    registerHouse(x, y);
  };

  const buildPaths = () => {
    const pathCanvas = () => makeCanvas(256, 64, (ctx, width, height) => {
      ctx.fillStyle = '#c4cfe3';
      ctx.fillRect(0, 0, width, height);
      const image = ctx.getImageData(0, 0, width, height);
      const data = image.data;
      for (let i = 0; i < data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 30;
        data[i] += noise;
        data[i + 1] += noise;
        data[i + 2] += noise;
      }
      ctx.putImageData(image, 0, 0);

      ctx.fillStyle = 'rgba(60,70,95,.18)';
      for (let i = 0; i < 60; i++) {
        ctx.fillRect(
          Math.random() * width,
          height * 0.2 + (i % 2) * height * 0.45,
          Math.random() * 30 + 8,
          height * 0.1,
        );
      }

      ctx.globalCompositeOperation = 'destination-in';
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, 'rgba(0,0,0,0)');
      gradient.addColorStop(0.22, 'rgba(0,0,0,1)');
      gradient.addColorStop(0.78, 'rgba(0,0,0,1)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    });

    const poleGeometry = new THREE.CylinderGeometry(0.06, 0.09, 3.2, 8);
    const poleMaterial = makeMaterial(COLORS.POLE_DARK, { roughness: 0.6, metalness: 0.4 });
    const bulbMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.BULB_LIGHT,
      toneMapped: false,
    });
    const lampMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      color: COLORS.PATH_LAMP,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    HOUSES.forEach((house) => {
      const distance = Math.hypot(house.x, house.y);
      const ux = house.x / distance;
      const uy = house.y / distance;
      const ax = ux * 3.8;
      const ay = uy * 3.8;
      const bx = house.x - ux * 3.6;
      const by = house.y - uy * 3.6;
      const length = Math.hypot(bx - ax, by - ay);
      addPath(ax, ay, bx, by);

      const planeGeometry = new THREE.PlaneGeometry(length, 3.4);
      planeGeometry.rotateX(-Math.PI / 2);
      const path = new THREE.Mesh(
        planeGeometry,
        new THREE.MeshStandardMaterial({
          map: makeTexture(pathCanvas(), length / 10, 1),
          transparent: true,
          roughness: 0.95,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      );
      path.userData.far = 1;
      path.rotation.y = -Math.atan2(by - ay, bx - ax);
      addToScene(scene, path, (ax + bx) / 2, 0.045, (ay + by) / 2);

      let side = 1;
      for (let d = 7; d < length - 3; d += 9, side = -side) {
        const px = ax + ux * d - uy * 2.5 * side;
        const py = ay + uy * d + ux * 2.5 * side;
        const group = new THREE.Group();
        const pole = new THREE.Mesh(poleGeometry, poleMaterial);
        pole.position.y = 1.6;
        group.add(pole);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bulbMaterial);
        bulb.position.y = 3.3;
        group.add(bulb);
        const lamp = new THREE.Sprite(lampMaterial);
        lamp.scale.set(2.8, 2.8, 1);
        lamp.position.y = 3.3;
        group.add(lamp);
        addToScene(scene, group, px, 0, py);
      }
    });
  };

  const updateRings = (time) => {
    HOUSES.forEach((house, index) => {
      rings[index].material.opacity = house.done ? 1 : 0.5 + 0.4 * Math.sin(time * 3 + index);
    });
  };

  const setRingDelivered = (index) => {
    rings[index].material.color.set(COLORS.STAR_YELLOW);
  };

  const resetRings = () => {
    rings.forEach((ring) => {
      ring.material.color.set(COLORS.DELIVERY_GREEN);
    });
  };

  return {
    buildHouse,
    buildPaths,
    updateRings,
    setRingDelivered,
    resetRings,
  };
}
