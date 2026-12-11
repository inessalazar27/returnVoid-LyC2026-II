/**
 * Conecta los botones del editor con la lógica de la aplicación.
 *
 * @param {{
 *   onLoadScenario: (key: string) => void,
 *   onRun: () => void,
 *   onStop: () => void,
 *   onReset: () => void,
 *   onToggleCamera: () => void,
 * }} handlers
 * @returns {{
 *   getSource: () => string,
 *   setSource: (value: string) => void,
 * }}
 */
export function createEditor({
  onLoadScenario,
  onRun,
  onStop,
  onReset,
  onToggleCamera,
}) {
  const source = document.getElementById('src');

  document.getElementById('btn-run').addEventListener('click', onRun);
  document.getElementById('btn-stop').addEventListener('click', onStop);
  document.getElementById('btn-reset').addEventListener('click', onReset);
  document.getElementById('btn-camera').addEventListener('click', onToggleCamera);

  return {
    getSource: () => source.value,
    setSource: (value) => {
      source.value = value;
    },
  };
}
