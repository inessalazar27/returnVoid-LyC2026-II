import { BATTERY, HUD, THRESHOLDS } from '../config.js';

/**
 * Conecta el panel de telemetría.
 *
 * @returns {{ update: (state: object, distance: number) => void }}
 */
export function createHud() {
  const batteryBar = document.getElementById('bb');
  const batteryText = document.getElementById('bt');
  const altitudeText = document.getElementById('al');
  const obstacleText = document.getElementById('ds');
  const positionText = document.getElementById('ps');
  const giftsText = document.getElementById('gf');
  const statusText = document.getElementById('st');

  const update = (state, distance) => {
    const battery = state.bat;

    batteryBar.style.width = `${battery}%`;
    batteryBar.style.background = battery > BATTERY.HUD_HIGH
      ? HUD.BATTERY_OK
      : battery > BATTERY.CRITICAL_RETURN
        ? HUD.BATTERY_WARN
        : HUD.BATTERY_LOW;

    batteryText.textContent = `${battery.toFixed(1)} %`;
    altitudeText.textContent = `${state.z.toFixed(1)} m`;
    obstacleText.textContent = distance >= HUD.NO_OBSTACLE ? HUD.EMPTY : `${distance} m`;
    obstacleText.style.color = distance < THRESHOLDS.OBSTACLE_WARN_DISTANCE ? HUD.OBSTACLE_WARN : '';
    positionText.textContent = `${state.x.toFixed(0)}, ${state.y.toFixed(0)}`;
    giftsText.textContent = `${state.cargo} / 2`;
    statusText.textContent = state.crash
      ? 'ACCIDENTE'
      : state.err
        ? 'ERROR'
        : state.armed
          ? (state.z > HUD.IN_FLIGHT_ALTITUDE ? 'EN VUELO' : 'ARMADO')
          : 'APAGADO';
  };

  return { update };
}
