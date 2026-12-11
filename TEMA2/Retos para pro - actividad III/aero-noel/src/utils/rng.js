/**
 * Generador pseudoaleatorio determinista con semilla.
 *
 * Reproduce exactamente la secuencia del generador original para que la
 * colocación de árboles, rocas, pájaros, estrellas y nieve sea idéntica.
 *
 * @param {number} seed Semilla inicial.
 * @returns {() => number} Función que devuelve un número en [0, 1).
 */
export function createRng(seed) {
  let state = seed;
  return function rnd() {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/**
 * Ruido determinista basado en una posición 3D.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @returns {number} Valor en [-0.5, 0.5).
 */
export function hashNoise(x, y, z) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return n - Math.floor(n) - 0.5;
}
