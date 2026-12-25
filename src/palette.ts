/**
 * Palet dunia: maksimum 48 warna dalam satu file.
 * Setiap material adalah "ramp" 4-6 langkah.
 * Aturan cahaya: matahari dari kiri-atas.
 *  - muka KIRI (barat/daya)  = lebih terang
 *  - muka KANAN (timur)       = lebih gelap
 *  - atas                     = paling terang
 * Bayangan menggeser ke biru/ungu; highlight menggeser ke hangat.
 */

export type Ramp = readonly string[];

export const PALETTE = {
  // --- Rumput (terrain) ---
  grass: ['#2f6b2f', '#3f8434', '#549c3e', '#6cb44a', '#87cb5e'] as const,
  grassDark: '#2a5c2a' as const, // bayangan di rumput (geser biru)
  grassLight: '#9ad86a' as const, // highlight rumput

  // --- Jerami / thatch (atap) ---
  thatch: ['#6b4a26', '#8a6231', '#a87c3c', '#c4954c', '#dcae62'] as const,
  thatchDark: '#54381e' as const, // garis atap / bayangan dalam

  // --- Kayu gelondong (half-timbered) ---
  wood: ['#3d2a18', '#54391f', '#6b4a26', '#845e30', '#9c743c'] as const,
  woodDark: '#2e2011' as const, // outline kayu (bukan hitam murni)

  // --- Plaster / dinding krem ---
  plaster: ['#a08a63', '#bda878', '#d7c491', '#ecd9a8', '#f8eac2'] as const,
  plasterShade: '#8a744f' as const, // bayangan plaster (geser ungu hangat)

  // --- Batu (fondasi & cerobong) ---
  stone: ['#55525e', '#6e6a78', '#8a8694', '#a6a2b0', '#c2bec9'] as const,
  stoneDark: '#454252' as const, // outline batu / mortir

  // --- Pintu kayu ---
  door: ['#4a3018', '#5f3d1e', '#754c26', '#8c5c30'] as const,
  doorDark: '#38240f' as const,

  // --- Cahaya hangat (jendela menyala) ---
  glow: ['#e8923c', '#ffb85c', '#ffd98a'] as const,
  glowDark: '#c77428' as const,

  // --- Aksen bunga / pot ---
  flowerRed: '#c8503c' as const,
  flowerYellow: '#e8c04a' as const,
  leaf: ['#2f6b2f', '#549c3e'] as const,

  // --- Asap ---
  smoke: ['#b8b4c4', '#d4d0dc'] as const,

  // --- Outline umum (ungu gelap, bukan hitam) ---
  outline: '#241d2e' as const,

  // --- Latar belakang ---
  bg: '#18181c' as const,
} as const;

/** Jumlah total warna harus <= 48. */
export function countColors(): number {
  const set = new Set<string>();
  const walk = (v: unknown): void => {
    if (typeof v === 'string') set.add(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(PALETTE);
  return set.size;
}
