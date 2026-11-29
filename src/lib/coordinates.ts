/**
 * ATURAN KOORDINAT PETA (tanpa React, dipakai peta & form lokasi).
 *
 *   parseCoordinates("-7.1928, 107.5401")  -> { latitude: -7.1928, longitude: 107.5401 }
 *   formatCoordinates(-7.1928, 107.5401)   -> "-7.192800, 107.540100"
 */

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

/** "-7.192815, 107.540122" */
export function formatCoordinates(latitude: number, longitude: number): string {
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}

/** Contoh format yang ditulis di bawah isian tempel koordinat. */
export const COORDINATE_EXAMPLE = "-7.192815, 107.540122";
