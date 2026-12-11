import * as THREE from 'three';

/**
 * Crea un canvas y ejecuta un dibujante sobre su contexto 2D.
 *
 * @param {number} width
 * @param {number} height
 * @param {(ctx: CanvasRenderingContext2D, width: number, height: number) => void} draw
 * @returns {HTMLCanvasElement}
 */
export function makeCanvas(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  return canvas;
}

/**
 * Convierte un canvas en una textura repetible.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {number} repeatX
 * @param {number} repeatY
 * @returns {THREE.CanvasTexture}
 */
export function makeTexture(canvas, repeatX, repeatY) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 4;
  return texture;
}

/**
 * Genera las texturas procedurales base del escenario.
 *
 * @returns {{
 *   glowTexture: THREE.CanvasTexture,
 *   snowTexture: THREE.CanvasTexture,
 *   snowTextureSmall: THREE.CanvasTexture,
 *   wallTexture: THREE.CanvasTexture,
 * }}
 */
export function createBaseTextures() {
  const glowTexture = new THREE.CanvasTexture(makeCanvas(64, 64, (ctx) => {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.25, 'rgba(255,255,255,.55)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }));

  const snowCanvas = makeCanvas(256, 256, (ctx, width, height) => {
    ctx.fillStyle = '#dfe8fa';
    ctx.fillRect(0, 0, width, height);
    const image = ctx.getImageData(0, 0, width, height);
    const data = image.data;
    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 26;
      data[i] += noise;
      data[i + 1] += noise;
      data[i + 2] += noise * 0.8;
    }
    ctx.putImageData(image, 0, 0);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.9})`;
      ctx.fillRect(Math.random() * width, Math.random() * height, 1.5, 1.5);
    }
  });
  const snowTexture = makeTexture(snowCanvas, 90, 90);
  const snowTextureSmall = makeTexture(snowCanvas, 6, 3);

  const wallCanvas = makeCanvas(256, 256, (ctx, width, height) => {
    ctx.fillStyle = '#9c3b34';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 12; i++) {
      const y = (i * height) / 12;
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(0, y, width, 2);
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      ctx.fillRect(0, y + 2, width, 2);
    }
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,200,180'},${Math.random() * 0.08})`;
      ctx.fillRect(
        Math.random() * width,
        Math.random() * height,
        Math.random() * 18 + 2,
        1,
      );
    }
  });
  const wallTexture = makeTexture(wallCanvas, 1, 1);

  return { glowTexture, snowTexture, snowTextureSmall, wallTexture };
}
