/**
 * Conecta los botones del editor con la lógica de la aplicación.
 *
 * @param {{
 *   onLoadScenario: (key: string) => void,
 *   onRun: () => void,
 *   onStop: () => void,
 *   onReset: () => void,
 *   onToggleCamera: () => void,
 *   onBatteryChange: (value: number) => void,
 * }} handlers
 * @returns {{
 *   getSource: () => string,
 *   setSource: (value: string) => void,
 *   setBattery: (value: number) => void,
 * }}
 */
export function createEditor({
  onLoadScenario,
  onRun,
  onStop,
  onReset,
  onToggleCamera,
  onBatteryChange,
}) {
  const source = document.getElementById('src');
  const batteryRange = document.getElementById('bat-range');
  const batteryValue = document.getElementById('bat-val');

  const clampBattery = (value) => Math.min(100, Math.max(1, Math.round(value)));

  const readBattery = () => clampBattery(Number(batteryRange?.value ?? 100));

  const setBattery = (value) => {
    if (!batteryRange || !batteryValue) {
      return;
    }
    const clamped = clampBattery(value);
    batteryRange.value = String(clamped);
    batteryValue.textContent = `${clamped} %`;
  };

  if (batteryRange && batteryValue) {
    setBattery(readBattery());
    batteryRange.addEventListener('input', () => {
      batteryValue.textContent = `${readBattery()} %`;
    });
    batteryRange.addEventListener('change', () => {
      if (onBatteryChange) {
        onBatteryChange(readBattery());
      }
    });
  }

  document.getElementById('btn-run').addEventListener('click', onRun);
  document.getElementById('btn-stop').addEventListener('click', onStop);
  document.getElementById('btn-reset').addEventListener('click', onReset);
  document.getElementById('btn-camera').addEventListener('click', onToggleCamera);

  return {
    getSource: () => source.value,
    setSource: (value) => {
      source.value = value;
    },
    setBattery,
  };
}
