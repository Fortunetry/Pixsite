/**
 * Mesin piksel isometrik 2:1.
 * Semua generator menggambar ke PixelBuf memakai indeks warna (string hex),
 * bukan warna bebas, supaya palet tetap <= 48 warna.
 */

export class PixelBuf {
  readonly w: number;
  readonly h: number;
  /** null = transparan */
  readonly px: (string | null)[];

  constructor(w: number, h: number, fill: string | null = null) {
    this.w = w;
    this.h = h;
    this.px = new Array(w * h).fill(fill);
  }

  set(x: number, y: number, color: string | null): void {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return;
    this.px[yi * this.w + xi] = color;
  }

  get(x: number, y: number): string | null {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return null;
    return this.px[yi * this.w + xi];
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, color);
  }

  /** Garis 2:1 (kemiringan isometrik): dx = 2 * dy. */
  line2to1(x0: number, y0: number, len: number, color: string): void {
    for (let i = 0; i < len; i++) this.set(x0 + i, y0 + Math.floor(i / 2), color);
  }

  /** Isi bentuk dengan warna; dipanggil dari generator bentuk. */
  fillPolygon(points: [number, number][], color: string): void {
    if (points.length < 3) return;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of points) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
      const xs: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++)
          this.set(x, y, color);
      }
    }
  }

  /** Outline selektif: hanya sisi tertentu (mis. tepi silhouette). */
  outlineEdge(x0: number, y0: number, x1: number, y1: number, color: string): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 0 : i / steps;
      this.set(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, color);
    }
  }
}

/** Deterministic PRNG (mulberry32) supaya varian seeded stabil. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
