/**
 * Generator sprite (semua digambar dari kode, memakai indeks warna palet).
 *  - makeGrassTile(seed)  : ground tile 32x16, 4 varian seed
 *  - makeFarmerHouse()    : rumah petani medieval di atas tapak 2x2 ubin
 *
 * Gaya mengikuti referensi: isometrik 2:1, atap besar berderet material,
 * dinding half-timbered, jendela hangat, cerobong batu + asap, celah sempit.
 */

import { PALETTE as P } from './palette';
import { PixelBuf, rng } from './pixel';

const G = P.grass;
const TH = P.thatch;
const PL = P.plaster;
const WD = P.wood;
const ST = P.stone;
const DR = P.door;
const GL = P.glow;

export const TILE_W = 32;
export const TILE_H = 16;

/** Proyeksi isometrik 2:1: 1 ubin = 32x16 px. */
export function iso(i: number, j: number): [number, number] {
  return [(i - j) * (TILE_W / 2), (i + j) * (TILE_H / 2)];
}

type Pt = [number, number];

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Kuas kecil dengan offset supaya koordinat lokal sprite bisa dipakai. */
class Brush {
  constructor(
    readonly buf: PixelBuf,
    readonly ox: number,
    readonly oy: number,
  ) {}

  set(x: number, y: number, c: string | null): void {
    this.buf.set(x + this.ox, y + this.oy, c);
  }

  get(x: number, y: number): string | null {
    return this.buf.get(x + this.ox, y + this.oy);
  }

  rect(x: number, y: number, w: number, h: number, c: string): void {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    const x1 = Math.round(x + w);
    const y1 = Math.round(y + h);
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) this.set(xx, yy, c);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: string): void {
    let x = Math.round(x0);
    let y = Math.round(y0);
    const x1r = Math.round(x1);
    const y1r = Math.round(y1);
    const dx = Math.abs(x1r - x);
    const dy = -Math.abs(y1r - y);
    const sx = x < x1r ? 1 : -1;
    const sy = y < y1r ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x, y, c);
      if (x === x1r && y === y1r) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  /** Garis tebal (t px) mengikuti arah garis. */
  thick(x0: number, y0: number, x1: number, y1: number, t: number, c: string): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let k = 0; k < t; k++) {
      const o = k - (t - 1) / 2;
      this.line(x0 + nx * o, y0 + ny * o, x1 + nx * o, y1 + ny * o, c);
    }
  }

  poly(pts: Pt[], c: string): void {
    const off = pts.map(([x, y]) => [x + this.ox, y + this.oy] as Pt);
    this.buf.fillPolygon(off, c);
  }

  outlineEdge(x0: number, y0: number, x1: number, y1: number, c: string): void {
    this.buf.outlineEdge(x0 + this.ox, y0 + this.oy, x1 + this.ox, y1 + this.oy, c);
  }

  /** Cat hanya jika piksel saat ini berwarna `under`. */
  paintOver(x: number, y: number, under: string, c: string): void {
    if (this.get(x, y) === under) this.set(x, y, c);
  }
}

/* ====================================================================== */
/*  GROUND TILE — rumput 32x16, 4 varian seed                              */
/* ====================================================================== */

/** Bentuk diamond ubin: |x-16|/16 + |y-8|/8 <= 1 */
function inTile(x: number, y: number): boolean {
  return Math.abs(x + 0.5 - 16) / 16 + Math.abs(y + 0.5 - 8) / 8 <= 1;
}

export function makeGrassTile(seed = 1): PixelBuf {
  const buf = new PixelBuf(TILE_W, TILE_H);
  const r = rng(seed * 7919 + 13);

  // 1) dasar: dua nilai berdekatan supaya tidak checkerboard
  for (let y = 0; y < TILE_H; y++) {
    for (let x = 0; x < TILE_W; x++) {
      if (!inTile(x, y)) continue;
      const n = Math.sin(x * 0.9 + seed * 1.7) + Math.cos(y * 1.3 - seed * 0.6);
      buf.set(x, y, n > 0.75 ? G[2] : G[1]);
    }
  }

  // 2) rumpun detail: 2-4 px, jarang, cluster (bukan noise)
  const clusters = 9 + Math.floor(r() * 3);
  for (let c = 0; c < clusters; c++) {
    const cx = 4 + Math.floor(r() * 24);
    const cy = 2 + Math.floor(r() * 12);
    const dark = r() < 0.55;
    const col = dark ? G[0] : r() < 0.7 ? G[2] : G[3];
    const n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const x = cx + Math.floor(r() * 3) - 1;
      const y = cy + Math.floor(r() * 3) - 1;
      if (inTile(x, y)) buf.set(x, y, col);
    }
  }

  // 3) helai rumput terang (highlight matahari kiri-atas)
  const blades = 2 + Math.floor(r() * 2);
  for (let b = 0; b < blades; b++) {
    const x = 5 + Math.floor(r() * 20);
    const y = 3 + Math.floor(r() * 9);
    if (inTile(x, y) && inTile(x, y - 1)) {
      buf.set(x, y, G[3]);
      buf.set(x, y - 1, G[4]);
    }
  }

  // 4) bunga kecil sparse
  const flowerChance = r();
  if (flowerChance < 0.75) {
    const fx = 7 + Math.floor(r() * 17);
    const fy = 4 + Math.floor(r() * 8);
    if (inTile(fx, fy)) buf.set(fx, fy, r() < 0.5 ? P.flowerYellow : '#f8eac2');
  }

  // 5) rim bawah-kanan tipis (bayangan tepi ubin, tetap halus)
  for (let y = 0; y < TILE_H; y++) {
    for (let x = 0; x < TILE_W; x++) {
      if (!inTile(x, y)) continue;
      const below = inTile(x, y + 1);
      const right = inTile(x + 1, y);
      const belowRight = inTile(x + 1, y + 1);
      // hanya sisi bawah (bukan sisi atas) yang diberi rim
      if (!belowRight && (below || right) && y > 7) {
        buf.set(x, y, G[0]);
      }
    }
  }
  return buf;
}

/* ====================================================================== */
/*  FARMER HOUSE — rumah petani medieval                                    */
/* ====================================================================== */

export const HOUSE_W = 72;
export const HOUSE_H = 104;
/** Titik jangkar sprite (pusat tapak di tanah) di dalam buffer. */
export const HOUSE_ANCHOR_X = 36;
export const HOUSE_ANCHOR_Y = 84;

export function makeFarmerHouse(): PixelBuf {
  const buf = new PixelBuf(HOUSE_W, HOUSE_H);
  const b = new Brush(buf, HOUSE_ANCHOR_X, HOUSE_ANCHOR_Y - 16);
  // RNG dimulai dari state setelah 1270 undian versi lama (bintik plester + tekstur gable)
  // supaya pola helai jerami acak di atap tetap sama persis seperti sebelum bintik dihapus.
  const r = rng(2531536599);

  // ---- geometri tapak: 2x2 ubin; rumah di-inset 0.3 ubin agar rumput terlihat ----
  const i0 = 0.3;
  const i1 = 1.7;
  const j0 = 0.3;
  const j1 = 1.7;
  const wallH = 28;
  const roofH = 22;
  const A = iso(i0, j0); // sudut atas
  const B = iso(i1, j0); // sudut kanan
  const C = iso(i1, j1); // sudut bawah (depan)
  const D = iso(i0, j1); // sudut kiri
  const up = (p: Pt, d: number): Pt => [p[0], p[1] - d];
  const Ap = up(A, wallH);
  const Bp = up(B, wallH);
  const Cp = up(C, wallH);
  const Dp = up(D, wallH);
  const R1 = up(iso(1, j0), wallH + roofH); // ujung belakang ridge
  const R2 = up(iso(1, j1), wallH + roofH); // ujung depan ridge
  const E1 = up(iso(i1, j0), wallH); // eave kanan-belakang
  const E2 = up(iso(i1, j1), wallH); // eave kanan-depan

  // ---- koordinat dinding (u = sepanjang dinding, v = tinggi dari tanah) ----
  const UL = Math.hypot(C[0] - D[0], C[1] - D[1]); // ~25.04 px
  const uxL = (C[0] - D[0]) / UL;
  const uyL = (C[1] - D[1]) / UL;
  const uxR = (B[0] - C[0]) / UL;
  const uyR = (B[1] - C[1]) / UL;
  const wallL = (u: number, v: number): Pt => [D[0] + uxL * u, D[1] + uyL * u - v];
  const wallR = (u: number, v: number): Pt => [C[0] + uxR * u, C[1] + uyR * u - v];
  const qL = (u0: number, u1: number, v0: number, v1: number): Pt[] => [
    wallL(u0, v0),
    wallL(u1, v0),
    wallL(u1, v1),
    wallL(u0, v1),
  ];
  const qR = (u0: number, u1: number, v0: number, v1: number): Pt[] => [
    wallR(u0, v0),
    wallR(u1, v0),
    wallR(u1, v1),
    wallR(u0, v1),
  ];
  const midU = UL / 2;

  const LEFT_BASE = PL[3];
  const RIGHT_BASE = PL[1];

  /* ---------- 1. BAYANGAN JATUH (baked, keras, ke kanan-bawah) ---------- */
  const SOX = 5;
  const SOY = 2;
  b.poly(
    [
      [A[0] + SOX, A[1] + SOY],
      [B[0] + SOX, B[1] + SOY],
      [C[0] + SOX, C[1] + SOY],
      [D[0] + SOX, D[1] + SOY],
    ],
    P.grassDark,
  );

  /* ---------- 2. DINDING ---------- */
  b.poly([D, C, Cp, Dp], LEFT_BASE); // kiri (terang)
  b.poly([C, B, Bp, Cp], RIGHT_BASE); // kanan (gelap) — plaster polos, tanpa bintik acak

  /* ---------- 3. FONDASI BATU (v 0..5) ---------- */
  // kiri (lebih terang)
  b.poly(qL(0, UL, 0, 5), ST[2]);
  b.poly(qL(0, UL, 3.4, 5), ST[3]);
  b.line(...wallL(0, 0), ...wallL(UL, 0), ST[1]);
  for (const u of [4.5, 10, 16, 21]) b.line(...wallL(u, 0), ...wallL(u, 3), ST[0]);
  for (const u of [2, 7.5, 13, 19, 23.5]) b.line(...wallL(u, 3), ...wallL(u, 5), ST[0]);
  // kanan (lebih gelap)
  b.poly(qR(0, UL, 0, 5), ST[1]);
  b.poly(qR(0, UL, 3.4, 5), ST[2]);
  b.line(...wallR(0, 0), ...wallR(UL, 0), ST[0]);
  for (const u of [4, 10, 16, 21]) b.line(...wallR(u, 0), ...wallR(u, 3), ST[0]);
  for (const u of [1.5, 7, 13, 19, 23]) b.line(...wallR(u, 3), ...wallR(u, 5), ST[0]);

  /* ---------- 4. RANGKA KAYU (half-timbered) ---------- */
  // balok ambang di atas fondasi (v 5..6.8)
  b.poly(qL(0, UL, 5, 6.8), WD[1]);
  b.poly(qL(0, UL, 6.0, 6.8), WD[2]);
  b.poly(qR(0, UL, 5, 6.8), WD[0]);
  b.poly(qR(0, UL, 6.0, 6.8), WD[1]);

  // balok atas / eave beam (v 26.4..28)
  b.poly(qL(0, UL, 26.4, 28), WD[1]);
  b.poly(qL(0, UL, 27.4, 28), WD[2]);
  b.poly(qR(0, UL, 26.4, 28), WD[0]);
  b.poly(qR(0, UL, 27.4, 28), WD[1]);

  // tiang sudut kiri (D)
  b.poly(qL(0, 2.4, 0, 28), WD[2]);
  b.line(...wallL(0, 0), ...wallL(0, 28), WD[3]);
  b.line(...wallL(2.4, 0), ...wallL(2.4, 28), WD[1]);

  // tiang sudut kanan (B)
  b.poly(qR(UL - 2.4, UL, 0, 28), WD[1]);
  b.line(...wallR(UL - 2.4, 0), ...wallR(UL - 2.4, 28), WD[0]);
  b.line(...wallR(UL, 0), ...wallR(UL, 28), WD[2]);

  // tiang sudut depan (C) — kolom vertikal 3 px yang menyatukan dua dinding
  for (let y = Cp[1]; y <= C[1]; y++) {
    b.set(C[0] - 1, y, WD[2]);
    b.set(C[0], y, WD[2]);
    b.set(C[0] + 1, y, WD[1]);
  }

  /* ---------- 5. GABLE (segitiga kiri-atas, bidang terang) ---------- */
  b.poly([Dp, Cp, R2], PL[3]); // plaster polos, tanpa bintik acak

  // jendela loteng kecil (menyala hangat) tepat di tengah gable
  const lu0 = midU - 2.6;
  const lu1 = midU + 2.6;
  const lv0 = 31.6;
  const lv1 = 36.8;
  b.poly(qL(lu0 - 0.9, lu1 + 0.9, lv0 - 0.9, lv1 + 0.9), WD[1]);
  b.poly(qL(lu0, lu1, lv0, lv1), GL[1]);
  b.poly(qL(lu0, lu1, lv0 + 2.6, lv1), GL[2]);
  b.line(...wallL(midU, lv0), ...wallL(midU, lv1), WD[1]);
  b.line(...wallL(lu0, lv0 + 2.5), ...wallL(lu1, lv0 + 2.5), WD[1]);

  // king post pendek di atas jendela loteng
  b.poly(qL(midU - 1, midU + 1, lv1 + 1.7, 46.6), WD[2]);
  b.line(...wallL(midU + 1, lv1 + 1.7), ...wallL(midU + 1, 46.6), WD[1]);

  /* ---------- 6. PINTU (dinding kiri) + kanopi papan ---------- */
  // Pintu diturunkan & kanopi dinaikkan supaya ada celah plester di antaranya.
  const dU0 = 5.6;
  const dU1 = 14.8;
  const dV0 = 4;
  const dV1 = 14.9;
  // kusen
  b.poly(qL(dU0 - 0.8, dU1 + 0.8, dV0 - 0.5, dV1 + 0.9), WD[3]);
  // daun pintu
  b.poly(qL(dU0, dU1, dV0, dV1), DR[2]);
  // papan vertikal
  for (const u of [dU0 + 2.3, dU0 + 4.6, dU0 + 6.9]) {
    b.line(...wallL(u, dV0 + 0.5), ...wallL(u, dV1 - 0.5), DR[1]);
  }
  // sorot atas & bayangan bawah
  b.line(...wallL(dU0, dV1 - 1), ...wallL(dU1, dV1 - 1), DR[3]);
  b.line(...wallL(dU0, dV0 + 1), ...wallL(dU1, dV0 + 1), DR[0]);
  // engsel besi + gagang
  for (const v of [7.2, 12.8]) b.line(...wallL(dU0 + 0.5, v), ...wallL(dU0 + 3.0, v), ST[3]);
  b.set(...wallL(dU1 - 1.7, 10.2), ST[4]);
  b.set(...wallL(dU1 - 1.7, 11.2), ST[3]);

  // kanopi papan kecil di atas pintu (menonjol keluar, arah +j)
  // Posisi lebih tinggi, papan lebih tipis, tanpa kurung gantung yang turun ke arah pintu.
  const OUT: Pt = [-0.894, 0.447]; // arah keluar dinding kiri (per px)
  const protrude = (p: Pt, d: number): Pt => [p[0] + OUT[0] * d, p[1] + OUT[1] * d];
  const awV = 23.7;
  const awOut = 3.4;
  const a0 = wallL(4.4, awV);
  const a1 = wallL(16.4, awV);
  const a2 = protrude(a1, awOut);
  const a3 = protrude(a0, awOut);
  // bayangan kanopi di dinding (di bawah garis kanopi)
  b.poly([wallL(4.4, awV - 1.6), wallL(16.4, awV - 1.6), a1, a0], PL[2]);
  // bidang atas kanopi (terang)
  b.poly([a0, a1, a2, a3], WD[4]);
  // tebal papan depan (tipis 1.6 px)
  b.poly([a3, a2, [a2[0], a2[1] + 1.6], [a3[0], a3[1] + 1.6]], WD[2]);
  b.line(a3[0], a3[1] + 1.8, a2[0] - 1.0, a2[1] + 1.8, WD[0]); // ujung kanan dipangkas 1 px agar tidak jadi titik menggantung
  // sisi kiri kanopi
  b.line(a0[0], a0[1], a3[0], a3[1], WD[1]);

  /* ---------- 7. JENDELA KANAN (eksplisit 2:1) + KOTAK BUNGA ---------- */
  // Kusen, palang, mullion, dan ambang digambar per kolom dengan langkah 2 px : 1 px
  // mengikuti sumbu dinding kanan (bukan hasil pembulatan poligon miring).
  const winX0 = 38; // scene art x
  const winCols = 12; // kolom 38..49 (tiang 2 px kiri/kanan, kaca 8 px)
  const winTopY = 59; // baris kusen paling atas di kolom kiri
  const winRow = (x: number): number => winTopY - Math.floor((x - winX0) / 2);
  const wSet = (sx: number, sy: number, c: string): void => b.set(sx - 33, sy - 57, c);
  for (let x = winX0; x < winX0 + winCols; x++) {
    const top = winRow(x);
    const col = x - winX0;
    for (let row = 0; row <= 9; row++) {
      let c: string;
      if (row === 0) c = col <= 3 ? WD[2] : WD[1]; // rel atas
      else if (row === 8) c = WD[1]; // rel bawah
      else if (row === 9) c = WD[2]; // ambang / sill
      else if (col < 2) c = col === 0 ? WD[2] : WD[1]; // tiang kiri
      else if (col >= 10) c = col === 10 ? WD[1] : WD[0]; // tiang kanan
      else if (row <= 3) c = GL[2]; // kaca atas (lebih terang)
      else if (row === 4) c = WD[1]; // palang tengah 2:1
      else c = GL[1]; // kaca bawah (lebih hangat)
      if ((col === 5 || col === 6) && row >= 1 && row <= 7) {
        c = col === 5 ? WD[2] : WD[1]; // mullion vertikal 2 px
      }
      wSet(x, top + row, c);
    }
  }

  // kotak bunga di bawah jendela
  const fbU0 = 6.8;
  const fbU1 = 17.8;
  const fbV0 = 8.6;
  const fbV1 = 10.8;
  b.poly(qR(fbU0, fbU1, fbV0, fbV1), WD[2]);
  b.poly(qR(fbU0, fbU1, fbV1 - 0.8, fbV1), WD[3]);
  b.line(...wallR(fbU0, fbV0), ...wallR(fbU1, fbV0), WD[0]);
  // daun + bunga di atas kotak (di bawah ambang, tidak menutupi kaca)
  const blooms: Array<[number, number, string]> = [
    [8.2, 11.0, P.flowerRed],
    [10.6, 11.6, P.flowerYellow],
    [13.0, 11.0, P.flowerRed],
    [15.4, 11.6, P.flowerYellow],
  ];
  for (const [u, v, col] of blooms) {
    const p = wallR(u, v);
    b.set(p[0], p[1], col);
    b.set(p[0] + 1, p[1], col);
    b.set(p[0], p[1] - 1, col);
    b.set(p[0] + 1, p[1] - 1, G[3]);
    b.set(p[0] - 1, p[1], G[2]);
    b.set(p[0] + 2, p[1] + 1, G[2]);
  }

  /* ---------- 8. ATAP JERAMI (bidang miring kanan, terlihat) ---------- */
  b.poly([R1, R2, E2, E1], TH[2]);

  // titik pada bidang atap: t = ridge->eave (0..1), u = sepanjang ridge (0..1)
  const RP = (t: number, u: number): Pt => lerp(lerp(R1, E1, t), lerp(R2, E2, t), u);

  // DERETAN BARIS JERAMI: garis sejajar ridge, bertumpuk dari ridge ke eave
  const ROWS = 6;
  for (let k = 0; k < ROWS; k++) {
    const t = (k + 0.55) / ROWS;
    const hi = RP(t - 0.05, 0);
    const hi2 = RP(t - 0.05, 1);
    const mid = RP(t + 0.005, 0);
    const mid2 = RP(t + 0.005, 1);
    const sh = RP(t + 0.075, 0);
    const sh2 = RP(t + 0.075, 1);
    b.thick(hi[0], hi[1], hi2[0], hi2[1], 1, TH[4]); // sorot atas baris
    b.thick(mid[0], mid[1], mid2[0], mid2[1], 2, TH[3]); // badan baris
    b.thick(sh[0], sh[1], sh2[0], sh2[1], 1, TH[1]); // bayangan bawah baris
  }

  // helai jerami: goresan pendek searah jatuh atap (dari ridge ke eave)
  for (let s = 0; s < 12; s++) {
    const t = 0.1 + r() * 0.72;
    const u = 0.08 + r() * 0.84;
    const s0 = RP(t, u);
    const s1 = RP(t + 0.055, u + (r() - 0.5) * 0.03);
    b.line(s0[0], s0[1], s1[0], s1[1], r() < 0.6 ? TH[4] : TH[1]);
  }

  // tepi bawah atap (eave): 2 px gelap
  b.thick(E1[0], E1[1], E2[0], E2[1], 2, TH[0]);

  // ridge cap: gulungan jerami (highlight di atas, gelap di bawah)
  b.thick(R1[0], R1[1] + 0.5, R2[0], R2[1] + 0.5, 2, TH[3]);
  b.thick(R1[0], R1[1] - 0.5, R2[0], R2[1] - 0.5, 1, TH[4]);
  b.thick(R1[0], R1[1] + 1.8, R2[0], R2[1] + 1.8, 1, TH[0]);
  b.line(R1[0], R1[1] - 1.4, R2[0], R2[1] - 1.4, TH[0]);

  // bayangan eave di dinding (di bawah balok atas)
  b.poly(qL(0, UL, 24.8, 26.4), PL[1]);
  b.poly(qR(0, UL, 24.8, 26.4), PL[0]);

  // barge board (papan tepi atap) di sisi gable — ramping 2 px
  b.thick(R2[0], R2[1], E2[0], E2[1], 1.6, WD[3]);
  b.line(R2[0] - 1.3, R2[1], E2[0] - 1.3, E2[1], WD[0]);
  b.thick(R2[0], R2[1], Dp[0], Dp[1], 1.6, WD[3]);
  b.line(R2[0] - 1.2, R2[1] - 1, Dp[0] - 1.2, Dp[1] - 1, WD[0]);

  // outline tepi kanan atap digambar SEBELUM cerobong, supaya cerobong menutupinya
  // dan tidak ada garis atap yang menembus badan cerobong.
  b.outlineEdge(R1[0], R1[1], E1[0], E1[1], TH[0]);

  /* ---------- 9. CEROBONG BATU ---------- */
  const chL = 10.2;
  const chR = 17.2;
  const chTop = -41;
  const chCap = -43.4;
  const chBase = -18;
  // badan cerobong
  for (let y = chTop; y <= chBase; y++) {
    for (let x = Math.ceil(chL); x <= Math.floor(chR); x++) {
      let c: string = ST[2];
      if (x <= chL + 1) c = ST[3];
      else if (x >= chR - 1) c = ST[1];
      if ((y - chTop) % 4 === 0) c = ST[0]; // garis batu
      b.set(x, y, c);
    }
  }
  // nat vertikal batu (selang-seling)
  for (let y = chTop; y <= chBase; y++) {
    const row = Math.floor((y - chTop) / 4);
    const off = row % 2 === 0 ? 0 : 2;
    if ((y - chTop) % 4 !== 0) {
      for (const x0 of [12.2, 15.2]) {
        const x = Math.round(x0 + off);
        if (x > chL + 1 && x < chR - 1) b.set(x, y, ST[1]);
      }
    }
  }
  // tutup cerobong (lebih lebar 1 px tiap sisi)
  b.rect(chL - 1.2, chCap, chR - chL + 2.4, 2.6, ST[3]);
  b.rect(chL - 1.2, chCap, chR - chL + 2.4, 1, ST[4]);
  b.rect(chL - 1.2, chCap + 2.2, chR - chL + 2.4, 1.2, ST[1]);
  // outline selektif cerobong
  b.line(chL, chTop, chL, chBase, ST[0]);
  b.line(chR, chTop, chR, chBase, ST[0]);
  b.line(chL - 1.2, chCap, chR + 1.2, chCap, ST[0]);
  b.line(chL - 1.2, chCap + 3.2, chR + 1.2, chCap + 3.2, ST[0]);
  // bayangan kontak tipis di atap (bawah & kanan cerobong) supaya terlihat menancap
  for (let x = Math.floor(chL) - 1; x <= Math.floor(chR) + 2; x++) b.set(x, chBase + 1, TH[0]);
  for (let y = chBase - 2; y <= chBase; y++) b.set(Math.floor(chR) + 1, y, TH[1]);

  /* ---------- 10. ASAP (gumpalan bulat kecil, melayang ke kanan-atas) ---------- */
  const px = Math.round((chL + chR) / 2);
  const puffs: Array<[number, number]> = [
    [px + 1, chCap - 4],
    [px + 5, chCap - 9],
    [px + 1, chCap - 14],
  ];
  for (const [x, y] of puffs) {
    b.set(x + 1, y - 1, P.smoke[1]);
    b.set(x + 2, y - 1, P.smoke[1]);
    b.set(x, y, P.smoke[1]);
    b.set(x + 1, y, P.smoke[0]);
    b.set(x + 2, y, P.smoke[0]);
    b.set(x + 3, y, P.smoke[0]);
    b.set(x + 1, y + 1, P.smoke[0]);
    b.set(x + 2, y + 1, P.smoke[0]);
  }

  /* ---------- 11. OUTLINE SILHOUETTE & GARIS KONTAK ---------- */
  // (tepi kanan atap sudah di-outline di bagian 8, sebelum cerobong)
  b.outlineEdge(Dp[0], Dp[1], D[0], D[1], WD[0]); // tepi kiri dinding
  b.outlineEdge(Bp[0], Bp[1], B[0], B[1], WD[0]); // tepi kanan dinding
  // garis kontak dengan tanah (ungu gelap, bukan hitam)
  b.line(D[0], D[1], C[0], C[1], P.outline);
  b.line(C[0], C[1], B[0], B[1], P.outline);

  return buf;
}
