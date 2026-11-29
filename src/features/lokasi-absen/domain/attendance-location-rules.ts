/**
 * ATURAN LOKASI ABSEN (tanpa React, bisa dites).
 *
 *   parseCoordinates("-7.1928, 107.5401")  -> { latitude: -7.1928, longitude: 107.5401 }
 *   isInsideArea({ distance_m: 120, accuracy_m: 30, radius_m: 100 }) -> true  (120 − 30 = 90 ≤ 100)
 */
import type { AttendanceLocationPayload, AttendanceLocationResource, LocationReviewReason } from "./attendance-location";

/** Pilihan radius cepat di form (meter). */
export const RADIUS_PRESETS = [50, 100, 150, 200, 300] as const;

/** Batas radius yang diterima server (meter). */
export const RADIUS_MIN = 10;
export const RADIUS_MAX = 2000;

/** Saran radius yang ditulis di form. */
export const RADIUS_HINT = "Disarankan 50–300 m. Area kebun dengan sinyal GPS lemah boleh lebih besar.";

// Aturan koordinat dipakai bersama peta (lihat lib/coordinates.ts); diteruskan dari sini supaya impor lama tetap jalan.
export { formatCoordinates, isValidLatitude, isValidLongitude, parseCoordinates } from "@/lib/coordinates";

/**
 * Aturan longgar pengecekan area (PRD 9.1): absen valid bila (jarak − akurasi GPS) ≤ radius.
 * Dihitung server; di web dipakai untuk menjelaskan angka di Absen Bertanda.
 */
export function isInsideArea({ distance_m, accuracy_m, radius_m }: { distance_m: number; accuracy_m: number; radius_m: number }) {
  return Math.max(0, distance_m - accuracy_m) <= radius_m;
}

/** Teks alasan "Lokasi Perlu Ditinjau" (ambang dari server, lihat AttendanceLocationSummary.review_thresholds). */
export const REVIEW_REASON_LABEL: Record<LocationReviewReason, string> = {
  outside_over_threshold: "Di luar area di atas ambang",
  unused_30_days: "Tidak dipakai 30 hari",
  without_group: "Belum punya regu",
  low_accuracy: "Akurasi GPS rendah",
};

/**
 * Isian simpan dari lokasi yang sudah ada, dengan sebagian isian diubah, mis. untuk Nonaktifkan / Aktifkan
 * dari menu tabel tanpa membuka form:
 *   payloadFromLocation(lokasi, { is_active: false })
 */
export function payloadFromLocation(
  location: AttendanceLocationResource,
  changes: Partial<AttendanceLocationPayload> = {},
): AttendanceLocationPayload {
  return {
    name: location.name,
    sub_unit_id: location.sub_unit?.id ?? "",
    latitude: location.latitude,
    longitude: location.longitude,
    radius_m: location.radius_m,
    is_active: location.is_active,
    notes: location.notes ?? "",
    work_group_ids: location.work_groups.map((group) => group.id),
    ...changes,
  };
}
