/**
 * LOG AUDIT: catatan siapa mengubah apa dan kapan (khusus dilihat Admin SDM).
 *
 * Dicatat LENGKAP untuk karyawan, penugasan, mutasi / penambahan / penonaktifan, jadwal, regu,
 * master, upah, kunci periode, dan akun. Absensi & lembur TIDAK dicatat per sel (terlalu banyak);
 * cukup satu catatan ringkas per unggahan, sedangkan barisnya hanya menyimpan perubahan terakhir.
 */

/** Satu isian yang berubah, mis. { field: "phone", old_value: "0812...", new_value: "0813..." }. */
export interface AuditLogChange {
  field: string;
  old_value: string | null;
  new_value: string | null;
}

/** Satu catatan, seperti yang dikirim GET /api/audit-logs. */
export interface AuditLogResource {
  id: string;
  /** Pelaku, disalin SAAT kejadian. `id` null = proses sistem atau akun yang sudah dihapus. */
  user: {
    id: string | null;
    name: string;
    /** "Admin SDM" / "Admin Sub Unit" */
    role: string | null;
    /** Sub unit pelaku (Admin Sub Unit). null = Admin SDM. */
    sub_unit_name: string | null;
  };
  /** Kode kejadian, lihat AUDIT_ACTIONS: "dibuat", "diubah", "dihapus", ... */
  action: string;
  /** Kode jenis data untuk filter, mis. "karyawan" (lihat AUDIT_ENTITY_OPTIONS) */
  entity_type: string;
  /** Nama jenis data, mis. "Karyawan" */
  entity_type_label: string;
  entity_id: string | null;
  /** Nama data yang diubah, mis. nama karyawan */
  entity_label: string | null;
  changes: AuditLogChange[];
  ip_address: string | null;
  /** ISO, termasuk jam */
  created_at: string;
}

/** Saringan & halaman daftar log. Tanggal "YYYY-MM-DD"; teks kosong = tidak disaring. */
export interface AuditLogQuery {
  from: string;
  to: string;
  /** Cari di nama pelaku & nama data */
  search: string;
  /** Kode kejadian (AUDIT_ACTIONS) */
  action: string;
  /** Kode jenis data (AUDIT_ENTITY_OPTIONS) */
  entity_type: string;
  /** Mulai 1 */
  page: number;
  per_page: number;
}

/** Isi `data` dari GET /api/audit-logs: satu halaman catatan, terbaru di atas. */
export interface AuditLogPage {
  items: AuditLogResource[];
  meta: { current_page: number; per_page: number; total: number; last_page: number };
}
