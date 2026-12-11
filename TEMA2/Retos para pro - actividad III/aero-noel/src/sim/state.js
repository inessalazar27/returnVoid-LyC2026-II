import { BATTERY } from '../config.js';

/**
 * Estado mutable del dron.
 *
 * Las coordenadas `x` e `y` son el plano horizontal y `z` la altitud.
 */
export const droneState = {
  x: 0,
  y: 0,
  z: 0,
  bat: BATTERY.INITIAL_A,
  armed: false,
  cargo: 2,
  t: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  moving: false,
  crash: false,
  err: false,
};

let initialBattery = BATTERY.INITIAL_A;

/**
 * Define la batería inicial del escenario actual.
 *
 * @param {number} value
 */
export function setInitialBattery(value) {
  initialBattery = value;
}

/**
 * Devuelve la batería inicial del escenario actual.
 *
 * @returns {number}
 */
export function getInitialBattery() {
  return initialBattery;
}

/**
 * Reinicia el estado del dron conservando la batería inicial.
 */
export function resetDroneState() {
  Object.assign(droneState, {
    x: 0,
    y: 0,
    z: 0,
    bat: initialBattery,
    armed: false,
    cargo: 2,
    t: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    moving: false,
    crash: false,
    err: false,
  });
}
