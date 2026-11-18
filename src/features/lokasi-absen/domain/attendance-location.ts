/**
 * LOKASI ABSEN: titik + radius tempat karyawan Casual boleh absen mandiri dari aplikasi mobile.
 * Lokasi dipasangkan ke Regu Kerja (satu regu boleh punya banyak lokasi). PRD Absensi Mobile 8.4.
 *
 *   {
 *     id: "loc-1", name: "Kebun Kertamanah – Blok Teh 12",
 *     sub_unit: { id: "sub-3", name: "Kebun Kertamanah" },
 *     latitude: -7.1928, longitude: 107.5401, radius_m: 150, is_active: true,
 *     notes: "Titik kumpul pemetik", work_groups: [{ id: "wg-1", name: "Regu Petik A" }], work_groups_count: 1
 *   }
 */
export interface AttendanceLocationResource {
  id: string;
  name: string;
  /** Hanya untuk membantu pencarian; lokasi tetap boleh dipakai regu sub unit lain. */
  sub_unit: { id: string; name: string } | null;
  latitude: number;
  longitude: number;
  /** Radius area absen dalam meter */
  radius_m: number;
  /** Nonaktif = tidak dikirim ke HP dan tidak dipakai pengecekan area; riwayat tetap. */
  is_active: boolean;
  notes: string | null;
  work_groups: { id: string; name: string }[];
  work_groups_count: number;
}

/** Isian form tambah / ubah lokasi. */
export interface AttendanceLocationPayload {
  name: string;
  sub_unit_id: string;
  latitude: number;
  longitude: number;
  radius_m: number;
  is_active: boolean;
  notes: string;
  work_group_ids: string[];
}

/** Angka ringkasan di atas daftar lokasi. */
export interface AttendanceLocationSummary {
  active: number;
  inactive: number;
  work_groups_with_location: number;
  work_groups_total: number;
  mobile_events_this_month: number;
  casual_employees: number;
  outside_area: { count: number; rate: number };
}
