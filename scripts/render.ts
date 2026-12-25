/**
 * Render PNG 8x untuk art check:
 *   out/scene-8x.png  — rumah petani di atas 4 ubin rumput
 *   out/sheet-8x.png  — lembar uji: 4 varian ubin rumput + rumah
 */
import { PALETTE, countColors } from '../src/palette';
import { PixelBuf } from '../src/pixel';
import { renderScene } from '../src/world';
import { makeFarmerHouse, makeGrassTile, TILE_H, TILE_W } from '../src/sprites';
import { writePng } from './png';

const SCALE = 8;
const BG = PALETTE.bg;

function hexToRgb(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/** Perbesar buf dengan nearest-neighbor kelipatan `s`, latar `bg`. */
function toRgba(buf: PixelBuf, s: number, bg = BG): Uint8Array {
  const w = buf.w * s;
  const h = buf.h * s;
  const out = new Uint8Array(w * h * 4);
  const [br, bgc, bb] = hexToRgb(bg);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = buf.px[Math.floor(y / s) * buf.w + Math.floor(x / s)];
      const [r, g, b] = c ? hexToRgb(c) : [br, bgc, bb];
      const i = (y * w + x) * 4;
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = 255;
    }
  }
  return out;
}

function roundTripCheck(scene: PixelBuf, s: number): void {
  const w = scene.w * s;
  const h = scene.h * s;
  const rgba = toRgba(scene, s);
  const seen = new Set<string>();
  let transparent = 0;
  for (let y = 0; y < h; y += s) {
    for (let x = 0; x < w; x += s) {
      const i = (y * w + x) * 4;
      const key = `${rgba[i]},${rgba[i + 1]},${rgba[i + 2]}`;
      seen.add(key);
      if (rgba[i] === 0 && rgba[i + 1] === 0 && rgba[i + 2] === 0) transparent++;
    }
  }
  if (transparent > 0) throw new Error('Piksel hitam murni / kosong terdeteksi di scene!');
  console.log(`  scene ${scene.w}x${scene.h} art px -> ${w}x${h} px @${s}x, ${seen.size} warna unik di PNG`);
}

function stamp(dst: PixelBuf, src: PixelBuf, x: number, y: number): void {
  for (let yy = 0; yy < src.h; yy++)
    for (let xx = 0; xx < src.w; xx++) {
      const c = src.px[yy * src.w + xx];
      if (c) dst.set(x + xx, y + yy, c);
    }
}

// ---------- 1. scene utama ----------
const scene = renderScene();
roundTripCheck(scene, SCALE);
writePng('out/scene-8x.png', scene.w * SCALE, scene.h * SCALE, toRgba(scene, SCALE));

// ---------- 2. lembar uji (test sheet) ----------
const sheet = new PixelBuf(152, 140);
for (let k = 0; k < 4; k++) stamp(sheet, makeGrassTile([11, 29, 47, 71][k]), 8 + k * 36, 6);
stamp(sheet, makeFarmerHouse(), 40, 32);
writePng('out/sheet-8x.png', sheet.w * SCALE, sheet.h * SCALE, toRgba(sheet, SCALE));

// ---------- info ----------
console.log(`  palet: ${countColors()} warna (batas 48)`);
console.log(`  ubin rumput: ${TILE_W}x${TILE_H} px;  rumah: 72x104 px (jangkar 36,84)`);
console.log('  ditulis: out/scene-8x.png, out/sheet-8x.png');
