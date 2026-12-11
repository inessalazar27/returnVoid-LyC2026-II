import { droneState } from '../sim/state.js';
import { on } from '../utils/bus.js';

/**
 * Conecta el panel de log con el bus de eventos.
 *
 * @returns {{ clear: () => void }}
 */
export function createLog() {
  const container = document.getElementById('log');

  const clear = () => {
    container.innerHTML = '';
  };

  on('log', ({ message, className }) => {
    const line = document.createElement('div');
    line.className = className;
    line.textContent = `[${droneState.t.toFixed(1)}s] ${message}`;
    container.append(line);
    container.scrollTop = 1e9;
  });

  on('world:reset', clear);

  return { clear };
}
