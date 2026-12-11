/**
 * Bus de eventos síncrono y minimalista.
 *
 * Permite que la simulación comunique cambios a la capa de render y a la UI
 * sin crear dependencias directas entre ellas.
 */

const listeners = new Map();

/**
 * Suscribe un manejador a un evento.
 *
 * @param {string} event Nombre del evento.
 * @param {(payload: unknown) => void} handler Manejador.
 * @returns {() => void} Función para cancelar la suscripción.
 */
export function on(event, handler) {
  if (!listeners.has(event)) {
    listeners.set(event, new Set());
  }
  listeners.get(event).add(handler);
  return () => off(event, handler);
}

/**
 * Cancela la suscripción de un manejador.
 *
 * @param {string} event Nombre del evento.
 * @param {(payload: unknown) => void} handler Manejador.
 */
export function off(event, handler) {
  const handlers = listeners.get(event);
  if (handlers) {
    handlers.delete(handler);
  }
}

/**
 * Emite un evento de forma síncrona.
 *
 * @param {string} event Nombre del evento.
 * @param {unknown} [payload] Datos del evento.
 */
export function emit(event, payload) {
  const handlers = listeners.get(event);
  if (!handlers) {
    return;
  }
  for (const handler of [...handlers]) {
    handler(payload);
  }
}
