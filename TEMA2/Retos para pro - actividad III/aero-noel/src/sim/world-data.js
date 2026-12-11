/**
 * Datos lógicos del mundo: obstáculos, casas y caminos.
 *
 * No contiene objetos de three.js ni referencias al DOM.
 */

export const OBSTACLES = [];

export const HOUSES = [];

export const PATHS = [];

/**
 * Registra un obstáculo cilíndrico.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} radius
 * @param {number} height
 */
export function registerObstacle(x, y, radius, height) {
  OBSTACLES.push({ x, y, r: radius, h: height });
}

/**
 * Registra una casa lógica y devuelve su objeto de estado.
 *
 * @param {number} x
 * @param {number} y
 * @returns {{ x: number, y: number, done: boolean }}
 */
export function registerHouse(x, y) {
  const house = { x, y, done: false };
  HOUSES.push(house);
  return house;
}

/**
 * Añade un segmento de camino.
 *
 * @param {number} ax
 * @param {number} ay
 * @param {number} bx
 * @param {number} by
 */
export function addPath(ax, ay, bx, by) {
  PATHS.push([ax, ay, bx, by]);
}

/**
 * Marca todas las casas como no entregadas.
 */
export function resetHouses() {
  for (const house of HOUSES) {
    house.done = false;
  }
}
