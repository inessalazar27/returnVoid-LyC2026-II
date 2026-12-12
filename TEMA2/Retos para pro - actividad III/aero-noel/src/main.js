import * as THREE from 'three';
import {
  BATTERY,
  COLORS,
  DEFAULT_DELTA_TIME,
  MOUNTAIN_COLLISION,
  RNG_SEED,
  THRESHOLDS,
} from './config.js';
import { EXAMPLES } from './dsl/examples.js';
import { createInterpreter } from './dsl/interpreter.js';
import { lex } from './dsl/lexer.js';
import { parse } from './dsl/parser.js';
import { analyze } from './dsl/semantic.js';
import { createCamera, createCameraController } from './render/camera.js';
import { createDrone } from './render/drone.js';
import { createEffects } from './render/effects.js';
import { createLights } from './render/lights.js';
import { createGift } from './render/props/gift.js';
import { createHouseSystem } from './render/props/house.js';
import { createSnowmanSystem } from './render/props/snowman.js';
import { createTreeSystem } from './render/props/tree.js';
import {
  addObstacle,
  createBox,
  createRenderer,
  createSafeCheck,
} from './render/renderer.js';
import { createSky } from './render/sky.js';
import { createTerrain } from './render/terrain.js';
import {
  createDroneApi,
  distanceToObstacle,
} from './sim/drone-api.js';
import {
  droneState,
  resetDroneState,
  setInitialBattery,
} from './sim/state.js';
import { registerMountainObstacles } from './sim/mountain-data.js';
import {
  registerObstacle,
  resetHouses,
} from './sim/world-data.js';
import { createEditor } from './ui/editor.js';
import { createHud } from './ui/hud.js';
import { createLog } from './ui/log.js';
import { emit } from './utils/bus.js';
import { createRng } from './utils/rng.js';
import { createBaseTextures } from './utils/textures.js';

const canvas = document.getElementById('c');
const { renderer, scene } = createRenderer(canvas);
const camera = createCamera();
const safeCheck = createSafeCheck(renderer, scene);
const rnd = createRng(RNG_SEED);
const {
  glowTexture,
  snowTexture,
  snowTextureSmall,
  wallTexture,
} = createBaseTextures();

const effects = createEffects({ scene, glowTexture });
const sky = createSky({ scene, renderer, glowTexture });

sky.buildCore();
const lights = createLights(scene);
sky.buildMoon();
sky.buildStars(rnd);

const terrain = createTerrain({ scene, rnd, snowTexture, snowTextureSmall });
terrain.buildGround();
terrain.buildDunes();
terrain.buildRocks();
if (MOUNTAIN_COLLISION) {
  registerMountainObstacles();
}

const treeSystem = createTreeSystem({ scene, rnd, glowTexture });
const snowmanSystem = createSnowmanSystem({ scene, snowTextureSmall });
const houseSystem = createHouseSystem({
  scene,
  wallTexture,
  glowTexture,
  pushBulb: treeSystem.pushBulb,
  createChimneySmoke: effects.createChimneySmoke,
});
effects.attachHouseSystem(houseSystem);

houseSystem.buildHouse(30, 20);
houseSystem.buildHouse(-20, 25);

snowmanSystem.snowman(12, 0);
snowmanSystem.snowman(54, 0);
snowmanSystem.snowman(-8, -12);

{
  const group = new THREE.Group();
  createBox(group, 2.6, 1.4, 2.6, COLORS.SANTA_RED, 0, 0.7, 0);
  const lowerGift = createGift(2, 1.1, 2, COLORS.GIFT_GREEN);
  const upperGift = createGift(1.4, 0.9, 1.4, COLORS.GIFT_BLUE, COLORS.WHITE);
  lowerGift.position.y = 1.95;
  upperGift.position.y = 2.95;
  group.add(lowerGift, upperGift);
  addObstacle(scene, group, 26, 0, 1.8, 3.4);
}

{
  const bulbCounts = treeSystem.snapshotBulbCounts();
  addObstacle(scene, treeSystem.tree(0, 0, 1.2), 42, 0, 2, 8.4);
  scene.remove(scene.children[scene.children.length - 1]);
  treeSystem.restoreBulbCounts(bulbCounts);
}
treeSystem.tree(42, 0, 1.2);
registerObstacle(42, 0, 2, 8.4);

for (let i = 0; i < 40; i++) {
  const angle = rnd() * 2 * Math.PI;
  const radius = 50 + rnd() * 90;
  treeSystem.tree(Math.cos(angle) * radius, Math.sin(angle) * radius, 0.9 + rnd() * 0.9, true);
}

treeSystem.tree(-14, -26, 1, true);
treeSystem.tree(-26, 10, 1.1, true);
treeSystem.tree(14, -30, 1, true);

for (let i = 0; i < 45; i++) {
  const angle = rnd() * 2 * Math.PI;
  const radius = 105 + rnd() * 105;
  treeSystem.tree(Math.cos(angle) * radius, Math.sin(angle) * radius, 1 + rnd() * 1.2, true);
}

houseSystem.buildPaths();
terrain.buildScatterRocks();
sky.buildBirds(rnd);
terrain.buildHeliport();
treeSystem.buildLightInstances();
effects.buildSnow(rnd);
effects.buildTrail();

const drone = createDrone({ scene, glowTexture });

scene.traverse((object) => {
  if (object.isMesh && object.material && object.material.isMeshStandardMaterial) {
    object.receiveShadow = true;
    object.castShadow = !object.userData.far;
  }
});
terrain.getGround().castShadow = false;

const cameraController = createCameraController({
  renderer,
  camera,
  getState: () => droneState,
});

const execution = { currentLine: 0 };
let currentDeltaTime = DEFAULT_DELTA_TIME;
const droneApi = createDroneApi({
  getDeltaTime: () => currentDeltaTime,
  getCurrentLine: () => execution.currentLine,
});
const interpreter = createInterpreter({
  actions: droneApi.actions,
  sensors: droneApi.sensors,
  onLine: (line) => {
    execution.currentLine = line;
  },
});

let generator = null;
let elapsedTime = 0;

createLog();
const hud = createHud();

let editor;

const stopProgram = (quiet) => {
  generator = null;
  if (!quiet) {
    emit('log', { message: 'Programa detenido', className: 'warn' });
  }
};

const resetWorld = () => {
  stopProgram(true);
  resetDroneState();
  interpreter.reset();
  resetHouses();
  emit('world:reset');
};

const loadScenario = (key) => {
  const initial = key === 'A' ? BATTERY.INITIAL_A : BATTERY.INITIAL_B;
  editor.setSource(EXAMPLES[key]);
  editor.setBattery(initial);
  setInitialBattery(initial);
  resetWorld();
  emit('log', {
    message: `Escenario ${key} cargado. Presiona Ejecutar.`,
    className: '',
  });
};

const runProgram = () => {
  const source = editor.getSource();
  if (!source.trim()) {
    emit('log', { message: 'Escribe un programa o elige un escenario', className: 'warn' });
    return;
  }
  resetWorld();
  let ast;
  try {
    ast = parse(lex(source));
  } catch (error) {
    emit('log', { message: error.message, className: 'err' });
    return;
  }

  const { errors, warnings } = analyze(ast);
  for (const warning of warnings) {
    emit('log', { message: `Línea ${warning.line}: ${warning.message}`, className: 'warn' });
  }
  if (errors.length > 0) {
    for (const error of errors) {
      emit('log', { message: `Línea ${error.line}: ${error.message}`, className: 'err' });
    }
    return;
  }

  emit('log', { message: 'Ejecutando programa...', className: 'ok' });
  generator = interpreter.run(ast);
};

const crash = (message) => {
  droneState.crash = true;
  droneState.armed = false;
  generator = null;
  emit('log', { message: `¡${message}!`, className: 'err' });
};

const update = (dt) => {
  currentDeltaTime = dt;

  if (generator && !droneState.crash) {
    droneState.t += dt;
    try {
      if (generator.next().done) {
        generator = null;
        emit('log', {
          message: droneState.armed
            ? 'Programa terminó con motores armados'
            : 'Misión completada',
          className: droneState.armed ? 'warn' : 'ok',
        });
      }
    } catch (error) {
      generator = null;
      droneState.err = true;
      emit('log', { message: error.message, className: 'err' });
    }
  }

  if (droneState.armed) {
    droneState.bat = Math.max(
      0,
      droneState.bat - (BATTERY.DRAIN_BASE + (droneState.moving ? BATTERY.DRAIN_MOVING : 0)) * dt,
    );
    if (droneState.bat <= 0 && !droneState.crash) {
      crash('Batería agotada: caída libre');
    }
  }

  if (droneState.crash && droneState.z > 0) {
    droneState.z = Math.max(0, droneState.z - THRESHOLDS.CRASH_DESCENT_SPEED * dt);
  }

  if (
    !droneState.crash
    && droneState.z > THRESHOLDS.LOW_ALTITUDE
    && distanceToObstacle() < THRESHOLDS.COLLISION_DISTANCE
  ) {
    crash('Colisión con obstáculo');
  }

  effects.updateTrail(droneState);

  if (!droneState.moving) {
    droneState.vx = droneState.vy = droneState.vz = 0;
  }
  droneState.moving = false;
};

const render = (dt) => {
  drone.update(dt, elapsedTime, droneState);
  sky.updateBirds(dt, elapsedTime);
  effects.updateGifts(dt);
  houseSystem.updateRings(elapsedTime);
  treeSystem.updateLights(elapsedTime);
  effects.updateSnow(dt, elapsedTime);

  cameraController.update(dt);
  sky.updateEnvironment(camera.position, elapsedTime);
  const target = cameraController.getTarget();
  effects.updateSnowPosition(target.x, target.z);
  lights.shadowFollow(drone.group);
  effects.updateSmoke(dt);

  renderer.render(scene, camera);
  safeCheck();
  hud.update(droneState, distanceToObstacle());
};

let last = 0;

const loop = (timestamp) => {
  requestAnimationFrame(loop);
  const dt = Math.min((timestamp - last) / 1000 || 0, 0.05);
  last = timestamp;
  elapsedTime += dt;
  update(dt);
  render(dt);
};

editor = createEditor({
  onLoadScenario: loadScenario,
  onRun: runProgram,
  onStop: () => stopProgram(false),
  onReset: resetWorld,
  onToggleCamera: cameraController.toggleFollow,
  onBatteryChange: (value) => {
    setInitialBattery(value);
    resetWorld();
    emit('log', { message: `Batería inicial: ${value} %`, className: '' });
  },
});

editor.setSource(EXAMPLES.MIN);
resetWorld();
requestAnimationFrame(loop);
