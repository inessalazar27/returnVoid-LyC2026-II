/**
 * Datos compartidos del anillo de montañas del fondo.
 *
 * La capa de render y la lógica de colisión leen las mismas posiciones y
 * tamaños. `x` y `z` son las coordenadas horizontales del mundo de three.js;
 * `registerMountainObstacles` las traduce al plano lógico `(x, y)` que usa la
 * simulación.
 */

import { registerObstacle } from './world-data.js';

export const MOUNTAIN_BASE_Y = 25;

export const MOUNTAINS = Array.from({ length: 26 }, (_, index) => {
  const angle = (index / 26) * 2 * Math.PI;
  return {
    angle,
    x: Math.cos(angle) * 300,
    z: Math.sin(angle) * 300,
    radius: 40,
    height: 70,
  };
});

let registered = false;

/**
 * Registra las montañas como obstáculos lógicos con el mismo formato que el
 * resto de obstáculos del mundo.
 */
export function registerMountainObstacles() {
  if (registered) {
    return;
  }
  registered = true;
  for (const mountain of MOUNTAINS) {
    registerObstacle(mountain.x, mountain.z, mountain.radius, mountain.height);
  }
}
