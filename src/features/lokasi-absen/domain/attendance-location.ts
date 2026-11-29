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

  // --- Desain v2 (prompt backend desain v2, Bagian G). Opsional: kosong selama backend belum mengirimnya. ---

  /** Jumlah absen mobile bulan ini yang memakai lokasi ini */
  events_this_month?: number;
  /** Absen bulan ini yang di luar area; `rate` dalam persen (1,6 = 1,6%) */
  outside_area_this_month?: { count: number; rate: number };
  /** Lokasi perlu ditinjau (lihat `review_reasons`) */
  needs_review?: boolean;
  review_reasons?: LocationReviewReason[];
  /** Absen terakhir yang memakai lokasi ini; null = belum pernah dipakai */
  last_used_at?: string | null;
  updated_at?: string | null;
  /** Nama user yang terakhir mengubah */
  updated_by?: string | null;
  /** HANYA di detail (GET /attendance-locations/{id}): maks. 20 titik absen terbaru bulan ini, untuk pin di peta */
  recent_events?: { latitude: number; longitude: number; inside: boolean }[];
}

/**
 * Alasan lokasi perlu ditinjau (ambangnya pengaturan backend, keputusan pemilik 23 Nov 2026):
 *   outside_over_threshold  di luar area > 2% absen bulan ini
 *   unused_30_days          tidak dipakai absen 30 hari
 *   without_group           belum dipasangkan ke regu
 *   low_accuracy            rata-rata akurasi GPS lebih buruk dari 50 m
 */
export type LocationReviewReason = "outside_over_threshold" | "unused_30_days" | "without_group" | "low_accuracy";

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

  // --- Desain v2 (opsional selama backend belum mengirimnya) ---

  /** Lokasi aktif per subunit, terbanyak dulu */
  by_sub_unit?: { id: string; name: string; active: number }[];
  work_groups?: {
    without_location: number;
    /** Anggota regu yang regunya punya lokasi aktif */
    employees_covered: number;
    employees_uncovered: number;
    avg_locations_per_group: number;
  };
  /** Absen mobile bulan ini terhadap area lokasi */
  /** `avg_*` null bila belum ada absen mobile ber-GPS bulan ini */
  area?: { inside: number; outside: number; inside_rate: number; avg_accuracy_m: number | null; avg_distance_m: number | null };
  needs_review?: {
    total: number;
    outside_over_threshold: number;
    unused_30_days: number;
    without_group: number;
    low_accuracy: number;
  };
  /** Ambang yang dipakai server, untuk teks di layar */
  review_thresholds?: { outside_rate: number; unused_days: number; accuracy_m: number };
}
