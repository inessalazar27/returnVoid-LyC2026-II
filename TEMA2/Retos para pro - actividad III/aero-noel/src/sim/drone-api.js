import { SPEEDS, THRESHOLDS } from '../config.js';
import { emit } from '../utils/bus.js';
import { droneState } from './state.js';
import { HOUSES, OBSTACLES } from './world-data.js';

const log = (message, className = '') => emit('log', { message, className });

/**
 * Calcula la distancia libre al obstáculo más cercano.
 *
 * @returns {number} Distancia redondeada a un decimal.
 */
export function distanceToObstacle() {
  let best = 99;
  for (const obstacle of OBSTACLES) {
    const planar = Math.max(
      Math.hypot(droneState.x - obstacle.x, droneState.y - obstacle.y) - obstacle.r,
      0,
    );
    const distance = droneState.z > obstacle.h
      ? Math.hypot(planar, droneState.z - obstacle.h)
      : planar;
    best = Math.min(best, distance);
  }
  return +best.toFixed(1);
}

/**
 * Crea la API de simulación que consume el intérprete del lenguaje NOEL.
 *
 * @param {{
 *   getDeltaTime: () => number,
 *   getCurrentLine: () => number,
 * }} context
 */
export function createDroneApi({ getDeltaTime, getCurrentLine }) {
  const need = (condition, message) => {
    if (!condition) {
      throw new Error(`Línea ${getCurrentLine()}: ${message}`);
    }
  };

  const sensors = {
    leer_altitud: () => +droneState.z.toFixed(1),
    leer_bateria: () => +droneState.bat.toFixed(1),
    distancia_obstaculo: distanceToObstacle,
    leer_x: () => +droneState.x.toFixed(1),
    leer_y: () => +droneState.y.toFixed(1),
  };

  function* goTo(x, y, z, speed = SPEEDS.NORMAL) {
    need(
      [x, y, z].every((value) => typeof value === 'number' && isFinite(value)),
      'coordenadas numéricas requeridas',
    );

    while (true) {
      const dx = x - droneState.x;
      const dy = y - droneState.y;
      const dz = z - droneState.z;
      const distance = Math.hypot(dx, dy, dz);
      const step = speed * getDeltaTime();
      droneState.moving = true;

      if (distance <= step) {
        droneState.x = x;
        droneState.y = y;
        droneState.z = z;
        droneState.vx = droneState.vy = droneState.vz = 0;
        return;
      }

      droneState.vx = (dx / distance) * speed;
      droneState.vy = (dy / distance) * speed;
      droneState.vz = (dz / distance) * speed;
      droneState.x += droneState.vx * getDeltaTime();
      droneState.y += droneState.vy * getDeltaTime();
      droneState.z += droneState.vz * getDeltaTime();
      yield;
    }
  }

  const arm = () => need(droneState.armed, 'motores no armados: usa armar_motores!');

  const actions = {
    *armar_motores() {
      droneState.armed = true;
      log('Motores armados');
    },

    *despegar(height) {
      arm();
      log(`Despegando a ${height} m`);
      yield* goTo(droneState.x, droneState.y, height);
    },

    *mover_a(x, y, z) {
      arm();
      yield* goTo(x, y, z);
    },

    *aterrizar_seguro() {
      if (!droneState.armed) {
        return;
      }
      log('Aterrizando');
      yield* goTo(droneState.x, droneState.y, 0, SPEEDS.LANDING);
      droneState.armed = false;
      log('Aterrizaje seguro, motores apagados', 'ok');
    },

    *activar_retorno_base() {
      arm();
      log('Retorno a base (RTL)', 'warn');
      const altitude = Math.max(droneState.z, 12);
      yield* goTo(droneState.x, droneState.y, altitude, SPEEDS.RETURN);
      yield* goTo(0, 0, altitude, SPEEDS.RETURN);
      yield* actions.aterrizar_seguro();
    },

    *liberar_carga(weight) {
      arm();
      if (droneState.cargo <= 0) {
        log('Sin carga disponible', 'warn');
        return;
      }

      droneState.cargo--;
      const house = HOUSES.find(
        (candidate) => !candidate.done
          && Math.hypot(candidate.x - droneState.x, candidate.y - droneState.y) < THRESHOLDS.DELIVERY_RADIUS,
      );

      emit('gift:dropped', {
        x: droneState.x,
        y: droneState.z - 0.5,
        z: droneState.y,
      });

      const detail = typeof weight === 'number' ? ` (${weight} kg)` : '';
      if (house) {
        house.done = true;
        emit('house:delivered', { index: HOUSES.indexOf(house) });
        log(`Regalo entregado en casa ${HOUSES.indexOf(house) + 1}${detail}`, 'ok');
        if (HOUSES.every((candidate) => candidate.done)) {
          log('¡Feliz Navidad! Todas las entregas listas', 'ok');
        }
      } else {
        log(`Regalo soltado fuera de zona de entrega${detail}`, 'warn');
      }
    },

    *lista_santa(text, value) {
      const extra = value === undefined ? '' : ` ${value}`;
      log(`${text}${extra}`, 'ok');
    },

    *descansar(seconds) {
      let elapsed = 0;
      while ((elapsed += getDeltaTime()) < seconds) {
        yield;
      }
    },
  };

  return { actions, sensors, distanceToObstacle };
}
