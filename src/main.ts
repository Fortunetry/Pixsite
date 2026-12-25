/**
 * Halaman dunia pixel: 4 ubin rumput + satu rumah petani medieval.
 * PixiJS v8 (WebGPU, fallback WebGL). Semua sprite = 1 texel per art pixel,
 * diskalakan dengan zoom bilangan bulat 2x-5x, nearest, roundPixels.
 */
import { Application, Container, Sprite, Texture } from 'pixi.js';
import { PixelBuf } from './pixel';
import { buildWorld } from './world';

const MIN_ZOOM = 2;
const MAX_ZOOM = 5;

function bufToTexture(buf: PixelBuf): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = buf.w;
  canvas.height = buf.h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(buf.w, buf.h);
  for (let i = 0; i < buf.px.length; i++) {
    const c = buf.px[i];
    if (!c) continue;
    img.data[i * 4] = parseInt(c.slice(1, 3), 16);
    img.data[i * 4 + 1] = parseInt(c.slice(3, 5), 16);
    img.data[i * 4 + 2] = parseInt(c.slice(5, 7), 16);
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = Texture.from(canvas);
  tex.source.scaleMode = 'nearest';
  return tex;
}

async function main(): Promise<void> {
  const app = new Application();
  await app.init({
    resizeTo: window,
    backgroundColor: 0x18181c,
    antialias: false,
    roundPixels: true,
    preference: 'webgpu',
    resolution: 1,
    autoDensity: false,
  });
  document.getElementById('app')!.appendChild(app.canvas);

  const world = new Container();
  app.stage.addChild(world);

  for (const it of buildWorld()) {
    const sprite = new Sprite(bufToTexture(it.buf));
    sprite.anchor.set(it.ax, it.ay);
    sprite.x = it.x;
    sprite.y = it.y;
    sprite.roundPixels = true;
    sprite.label = it.name;
    world.addChild(sprite);
  }

  // ---- kamera: pusat dunia (art px) + zoom bulat 2x..5x ----
  let zoom = 4;
  let camX = 16;
  let camY = -12;
  const zoomLabel = document.getElementById('zoom-label')!;

  const applyCamera = (): void => {
    world.scale.set(zoom);
    world.x = Math.round(app.screen.width / 2 - camX * zoom);
    world.y = Math.round(app.screen.height / 2 - camY * zoom);
    zoomLabel.textContent = `Zoom ${zoom}x`;
  };

  const setZoom = (z: number): void => {
    zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(z)));
    applyCamera();
  };

  // scroll = zoom bulat
  app.canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      setZoom(zoom + (e.deltaY < 0 ? 1 : -1));
    },
    { passive: false },
  );

  // seret = geser kamera
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  app.canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    app.canvas.setPointerCapture(e.pointerId);
  });
  app.canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    camX -= (e.clientX - lastX) / zoom;
    camY -= (e.clientY - lastY) / zoom;
    lastX = e.clientX;
    lastY = e.clientY;
    applyCamera();
  });
  const endDrag = (e: PointerEvent): void => {
    dragging = false;
    if (app.canvas.hasPointerCapture(e.pointerId)) app.canvas.releasePointerCapture(e.pointerId);
  };
  app.canvas.addEventListener('pointerup', endDrag);
  app.canvas.addEventListener('pointercancel', endDrag);

  // keyboard: + / - zoom, panah geser kamera
  window.addEventListener('keydown', (e) => {
    // biarkan shortcut browser (mis. Ctrl +/-) tetap jalan
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '=') setZoom(zoom + 1);
    else if (e.key === '-' || e.key === '_') setZoom(zoom - 1);
    else if (e.key === 'ArrowLeft') camX -= 4;
    else if (e.key === 'ArrowRight') camX += 4;
    else if (e.key === 'ArrowUp') camY -= 4;
    else if (e.key === 'ArrowDown') camY += 4;
    else return;
    e.preventDefault();
    applyCamera();
  });

  // tombol HUD
  document.getElementById('zoom-in')?.addEventListener('click', () => setZoom(zoom + 1));
  document.getElementById('zoom-out')?.addEventListener('click', () => setZoom(zoom - 1));

  // dipanggil setelah PixiJS selesai mengubah ukuran, supaya kamera tetap di tengah
  app.renderer.on('resize', applyCamera);
  applyCamera();
}

main().catch((err) => {
  console.error(err);
  const el = document.getElementById('app');
  if (el) el.textContent = 'Gagal memuat PixiJS: ' + String(err);
});
