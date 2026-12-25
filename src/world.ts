/**
 * Komposisi dunia: 4 ubin rumput (2x2) + SATU rumah petani medieval.
 * Dipakai bersama oleh halaman (PixiJS) dan skrip render PNG 8x.
 */

import { PixelBuf } from './pixel';
import {
  HOUSE_ANCHOR_X,
  HOUSE_ANCHOR_Y,
  HOUSE_H,
  HOUSE_W,
  iso,
  makeFarmerHouse,
  makeGrassTile,
} from './sprites';

export interface PlacedSprite {
  buf: PixelBuf;
  /** posisi titik jangkar di koordinat dunia (art px) */
  x: number;
  y: number;
  /** anchor relatif 0..1 terhadap ukuran buffer */
  ax: number;
  ay: number;
  name: string;
}

/** Batas scene (koordinat art px) + offset ke buffer scene. */
export const SCENE = { ox: 10, oy: 50, w: 100, h: 110 } as const;

export function buildWorld(): PlacedSprite[] {
  const items: PlacedSprite[] = [];
  // 4 ubin rumput tersusun 2x2 (i = sumbu kanan-bawah, j = sumbu kiri-bawah)
  const seeds = [11, 29, 47, 71];
  let k = 0;
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 2; i++) {
      const [x, y] = iso(i, j);
      items.push({
        buf: makeGrassTile(seeds[k++]),
        x,
        y,
        ax: 0,
        ay: 0,
        name: `rumput-${i}${j}`,
      });
    }
  }
  // Rumah petani di tengah tapak 2x2 (art px ~ 16, 16)
  items.push({
    buf: makeFarmerHouse(),
    x: 16,
    y: 16,
    ax: HOUSE_ANCHOR_X / HOUSE_W,
    ay: HOUSE_ANCHOR_Y / HOUSE_H,
    name: 'rumah-petani',
  });

  return items;
}

/** Susun scene ke satu PixelBuf (1 px = 1 art pixel). */
export function renderScene(): PixelBuf {
  const scene = new PixelBuf(SCENE.w, SCENE.h);
  for (const it of buildWorld()) {
    const left = Math.round(it.x - it.ax * it.buf.w) + SCENE.ox;
    const top = Math.round(it.y - it.ay * it.buf.h) + SCENE.oy;
    for (let y = 0; y < it.buf.h; y++) {
      for (let x = 0; x < it.buf.w; x++) {
        const c = it.buf.px[y * it.buf.w + x];
        if (c) scene.set(left + x, top + y, c);
      }
    }
  }
  return scene;
}
