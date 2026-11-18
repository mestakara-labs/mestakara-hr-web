/**
 * ATURAN LOKASI ABSEN (tanpa React, bisa dites).
 *
 *   parseCoordinates("-7.1928, 107.5401")  -> { latitude: -7.1928, longitude: 107.5401 }
 *   isInsideArea({ distance_m: 120, accuracy_m: 30, radius_m: 100 }) -> true  (120 − 30 = 90 ≤ 100)
 */

/** Pilihan radius cepat di form (meter). */
export const RADIUS_PRESETS = [50, 100, 150, 200, 300] as const;

/** Batas radius yang diterima server (meter). */
export const RADIUS_MIN = 10;
export const RADIUS_MAX = 2000;

/** Saran radius yang ditulis di form. */
export const RADIUS_HINT = "Disarankan 50–300 m. Area kebun dengan sinyal GPS lemah boleh lebih besar.";

/**
 * Teks koordinat yang ditempel admin -> titik. Menerima "lat, lng" atau "lat lng".
 * null kalau formatnya salah atau di luar jangkauan.
 */
export function parseCoordinates(text: string): { latitude: number; longitude: number } | null {
  const match = text.trim().match(/^(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)$/);
  if (!match) return null;

  const latitude = Number(match[1].replace(",", "."));
  const longitude = Number(match[2].replace(",", "."));
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) return null;
  return { latitude, longitude };
}

export function isValidLatitude(value: number): boolean {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: number): boolean {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}

/**
 * Aturan longgar pengecekan area (PRD 9.1): absen valid bila (jarak − akurasi GPS) ≤ radius.
 * Dihitung server; di web dipakai untuk menjelaskan angka di Absen Bertanda.
 */
export function isInsideArea({ distance_m, accuracy_m, radius_m }: { distance_m: number; accuracy_m: number; radius_m: number }) {
  return Math.max(0, distance_m - accuracy_m) <= radius_m;
}

/** "-7.192815, 107.540122" */
export function formatCoordinates(latitude: number, longitude: number): string {
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}
