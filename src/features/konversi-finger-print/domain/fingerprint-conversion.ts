/**
 * KONVERSI FINGER PRINT -> DAFTAR HADIR (menu Kehadiran, desain v2 30 Nov 2026).
 *
 * Alurnya (wizard 4 langkah):
 *   1. Unggah File      : file ekspor mesin ("Daftar Catatan": ID mesin, nama, jam scan per tanggal) dibaca server -> draf konversi
 *   2. Cocokkan Karyawan: ID mesin -> karyawan (otomatis lewat No. Registrasi / pemetaan tersimpan; sisanya dipilih manual)
 *   3. Pratinjau        : Daftar Hadir hasil konversi per karyawan × tanggal (ada scan = K)
 *   4. Terapkan         : hasil ditulis ke Daftar Hadir periode & kelompok itu (sumber "finger_print")
 *
 * Aturan yang sudah diputuskan pemilik (30 Nov 2026):
 *   - ada scan pada tanggal itu -> K (scan tunggal juga K, TANPA tanda); tidak ada scan -> L bila Jadwal Kerja hari itu
 *     libur, selain itu kosong;
 *   - scan setelah tengah malam ikut hari sebelumnya bila Jadwal Kerja hari sebelumnya shift malam (tanpa jam batas),
 *     bisa dimatikan di pengaturan (hanya Superadmin);
 *   - yang berlaku DATA TERAKHIR dari metode apa pun (keputusan owner 1 Des 2026): tanggal yang ada scan menjadi K
 *     menggantikan kode dari Excel, pengajuan, mobile, atau koreksi manual (flag "conflict" = mengganti; data lama
 *     disimpan sebagai referensi). Tanggal tanpa scan tidak mengubah data mobile / pengajuan / koreksi manual;
 *   - hanya konversi terakhir per periode & kelompok yang "Diterapkan"; yang lama menjadi "Tergantikan".
 * Kontrak backend: docs/prompt-backend-konversi-finger-print.md. Field memakai snake_case seperti API.
 */
import type { EmployeeCategory } from "@/features/unggah-absensi";

/** Kelompok Daftar Hadir satu kategori (Tetap & PKWT punya file absen sendiri, tidak lewat finger print). */
export type ConversionTargetCategory = Exclude<EmployeeCategory, "permanent_pkwt">;

/**
 * Kelompok tujuan konversi: satu kategori, atau "all" = Semua karyawan (Casual + Daily Worker sekaligus,
 * keputusan owner 30 Nov 2026).
 */
export type ConversionCategory = ConversionTargetCategory | "all";

/** Status yang disimpan server. "Perlu Dicocokkan" bukan status, tetapi draf dengan `needs_action` = true. */
export type ConversionStatus = "draft" | "applied" | "superseded";

/** Pengguna yang melakukan sesuatu (mengunggah, menerapkan, menyimpan pemetaan). */
export interface ActorRef {
  id: string | null;
  name: string;
}

/** Satu baris pratinjau isi file mentah (maks. 20 ID pertama): jam scan per tanggal (5 tanggal pertama rentang file). */
export interface RawPreviewRow {
  machine_id: string;
  machine_name: string;
  /** Satu isi per tanggal; isi = daftar jam "HH:MM" (kosong = tidak ada scan). */
  days: string[][];
}

/** Hasil menerapkan konversi ke Daftar Hadir (juga dipakai layar "Selesai"). */
export interface ApplyResult {
  /** Karyawan yang Daftar Hadirnya terisi dari mesin */
  employees_filled: number;
  /** Karyawan aktif kelompok itu pada periode ini (pembanding "223 dari 338") */
  active_employees: number;
  k_days: number;
  /** Tanggal yang sudah K dari aplikasi mobile (isinya sama, tidak berubah) */
  kept_days: number;
  /** Tanggal yang kodenya dari pengajuan / mobile / koreksi manual DIGANTI K (data lama jadi referensi) */
  conflict_count: number;
  /** ID mesin yang belum dicocokkan (scan-nya tidak ikut) */
  unknown_id_count: number;
  /** Karyawan kelompok ini yang tidak punya data finger print maupun mobile */
  without_data_count: number;
  /** Salah satu konversi lama yang digantikan; null = tidak ada (lihat superseded_conversions) */
  superseded: { id: string; file_name: string } | null;
  /** SEMUA konversi yang digantikan ("Semua karyawan" bisa menggantikan Casual DAN Daily Worker) */
  superseded_conversions: { id: string; file_name: string }[];
  applied_at: string;
  applied_by: ActorRef | null;
}

/** Satu konversi (baris Riwayat Konversi / detail draf). */
export interface FingerprintConversion {
  id: string;
  status: ConversionStatus;
  /** Masih ada ID mesin yang perlu dicocokkan (nama berbeda / tidak dikenal) */
  needs_action: boolean;
  action_count: number;
  file_name: string;
  /** Ukuran file dalam byte */
  file_size: number;
  /** Periode tujuan, "YYYY-MM" */
  period: string;
  employee_category: ConversionCategory;
  /** Subunit terpilih; null = semua subunit */
  sub_unit: { id: string; name: string } | null;
  /** Rentang tanggal di file ("Periode: 01/10/2026 ~ 31/10/2026"), "YYYY-MM-DD" */
  file_period_start: string;
  file_period_end: string;
  /** Tanggal "Dicetak" di file, "YYYY-MM-DD"; null = tidak ada */
  printed_at: string | null;
  /** Rentang file berada di dalam periode tujuan */
  period_matches: boolean;
  machine_id_count: number;
  ids_with_scan: number;
  total_scans: number;
  /** Diisi setelah diterapkan (atau perkiraan dari pratinjau terakhir); null = belum ada */
  employees_filled: number | null;
  k_days: number | null;
  uploaded_by: ActorRef | null;
  created_at: string;
  applied_at: string | null;
  applied_by: ActorRef | null;
  /** Hanya di detail (GET /{id}) */
  raw_preview?: RawPreviewRow[];
  apply_result?: ApplyResult | null;
}

/** Kartu ringkasan di tab Riwayat Konversi. */
export interface ConversionKpi {
  /** Jumlah konversi periode ini, rinciannya diterapkan & draf */
  conversions: number;
  applied: number;
  drafts: number;
  employees_filled: number;
  active_employees: number;
  /** Karyawan yang datanya hanya dari aplikasi mobile */
  mobile_only: number;
  k_days: number;
  /** Jumlah DRAF yang masih punya ID perlu tindakan */
  needs_action: number;
  unknown_ids: number;
  name_mismatches: number;
}

/** Halaman data (server). */
export interface PageMeta {
  page: number;
  per_page: number;
  total: number;
}

/** Isi `data` GET /api/fingerprint-conversions. */
export interface ConversionList {
  kpi: ConversionKpi;
  items: FingerprintConversion[];
  meta: PageMeta;
}

export interface ConversionListQuery {
  period: string;
  employee_category?: ConversionCategory;
  page?: number;
}

/** Isian langkah 1 (dikirim multipart bersama file). */
export interface ConversionUploadPayload {
  file: File;
  period: string;
  employee_category: ConversionCategory;
  sub_unit_id: string | null;
  /** Draf lama yang diganti saat user mengganti file (dihapus server) */
  replace_conversion_id: string | null;
}

/** Kode galat 422 khusus konversi (dikirim server di samping `message`). */
export type ConversionErrorCode = "file_not_recognized" | "period_mismatch" | "period_locked" | "invalid_replace";

// ---------------------------------------------------------------------------
// Pengaturan aturan konversi (berlaku terus sampai diganti user)
// ---------------------------------------------------------------------------

export interface ConversionSettings {
  /** Scan setelah tengah malam dihitung untuk hari sebelumnya bila jadwal hari sebelumnya shift malam */
  night_shift_carry_over: boolean;
  updated_by: ActorRef | null;
  updated_at: string | null;
}

export interface ConversionSettingsPayload {
  night_shift_carry_over: boolean;
}

// ---------------------------------------------------------------------------
// Langkah 2: Cocokkan Karyawan
// ---------------------------------------------------------------------------

/**
 * Hasil pencocokan satu ID mesin:
 *   auto_registration        ID mesin = No. Registrasi karyawan (persis)
 *   saved_mapping            dari Pemetaan ID Mesin (menang atas No. Registrasi)
 *   name_mismatch            No. Registrasi cocok, nama di mesin berbeda -> perlu dikonfirmasi
 *   unknown                  tidak ada karyawan dengan nomor itu -> pilih karyawan / abaikan
 *   ignored                  ID ini diabaikan (tamu, vendor, uji coba)
 *   skipped_no_scan          tidak ada scan sama sekali di file
 *   skipped_not_in_category  karyawan bukan kelompok tujuan (mis. Tetap / PKWT)
 *   skipped_out_of_scope     karyawan di luar daftar dikelola Admin Sub Unit
 */
export type MatchResult =
  | "auto_registration"
  | "saved_mapping"
  | "name_mismatch"
  | "unknown"
  | "ignored"
  | "skipped_no_scan"
  | "skipped_not_in_category"
  | "skipped_out_of_scope";

/** Karyawan ringkas untuk tabel pencocokan & pemetaan. */
export interface MatchEmployee {
  id: string;
  name: string;
  registration_number: string;
  /** Label status kepegawaian, mis. "Casual Harian" */
  employment_status: string;
  sub_unit_name: string | null;
  position_name: string | null;
  /** Keterangan jabatan, mis. "F&B" (tampil "Supervisor (F&B)"). null = tidak ada. */
  position_description: string | null;
}

/** Satu baris tabel Cocokkan Karyawan. */
export interface MatchRow {
  machine_id: string;
  machine_name: string;
  employee: MatchEmployee | null;
  /** Jumlah tanggal yang punya scan */
  scan_days: number;
  result: MatchResult;
}

export interface MatchSummary {
  /** Cocok otomatis (No. Registrasi) + pemetaan tersimpan */
  auto_count: number;
  saved_mapping_count: number;
  name_mismatch_count: number;
  unknown_count: number;
  ignored_count: number;
  skipped_no_scan_count: number;
  skipped_not_in_category_count: number;
  skipped_out_of_scope_count: number;
  /** Karyawan kelompok ini yang tidak punya ID di file */
  without_fingerprint: { with_mobile: number; without_data: number };
}

/** Isi `data` GET /api/fingerprint-conversions/{id}/matches. */
export interface MatchList {
  summary: MatchSummary;
  rows: MatchRow[];
}

/** Saran karyawan untuk ID tidak dikenal (pop up Pilih Karyawan). */
export interface EmployeeSuggestion {
  employee: MatchEmployee;
  /** Kemiripan nama 0–100 */
  similarity: number;
}

// ---------------------------------------------------------------------------
// Langkah 3: Pratinjau Daftar Hadir
// ---------------------------------------------------------------------------

/**
 * Tanda satu sel:
 *   from_mobile   tanggal itu sudah K dari aplikasi mobile (K•), isinya sama
 *   conflict      MENGGANTI: ada scan, sebelumnya kode lain dari pengajuan / mobile / koreksi manual; menjadi K
 *                 (data lama disimpan sebagai referensi). `code` = K, `source` = finger_print.
 *   carried_over  ada scan dini hari dari tanggal berikutnya yang dihitung di sini (pulang shift malam)
 *   night_scan_no_schedule  ada scan ≤ 06.00 tetapi hari sebelumnya tidak berjadwal shift malam -> tetap K di sini,
 *                 PERINGATAN saja supaya admin mengecek (mungkin pulang shift malam yang jadwalnya belum diisi)
 *   outside_file  tanggal di luar rentang file (file sebagian bulan): isi tersimpan ditampilkan apa adanya, TIDAK ditulis
 *                 saat diterapkan, tidak ikut totals / summary
 */
export type PreviewCellFlag = "from_mobile" | "conflict" | "carried_over" | "night_scan_no_schedule" | "outside_file";

/** Satu sel karyawan × tanggal. */
export interface PreviewCell {
  /** "YYYY-MM-DD" */
  date: string;
  /** Kode hasil: K dari mesin, atau kode yang sudah ada (L, I, S, C, DW); null = kosong */
  code: string | null;
  flag: PreviewCellFlag | null;
  /** Jam scan tanggal itu ("HH:MM"), setelah scan dini hari dipindah */
  scans: string[];
  /** Scan dari tanggal berikutnya yang dihitung untuk tanggal ini (tanda ⁺¹) */
  carried_scans: string[];
  /**
   * Asal kode: "finger_print" (hasil konversi: K dari scan, atau L dari Jadwal Kerja pada hari tanpa scan),
   * "import_excel", "mobile", "supervisor", "manual"; null = kosong.
   */
  source: string | null;
}

/** Karyawan lengkap untuk baris pratinjau (kolom template Daftar Hadir). */
export interface PreviewEmployee extends MatchEmployee {
  cost_center_code: string | null;
  cost_center_description: string | null;
}

export interface PreviewRow {
  employee: PreviewEmployee;
  machine_id: string;
  cells: PreviewCell[];
  totals: { k: number; l: number; i_s: number };
}

export interface PreviewSummary {
  employees_filled: number;
  /** Rincian "214 cocok otomatis + 9 dikonfirmasi" */
  auto_count: number;
  confirmed_count: number;
  without_fingerprint: number;
  k_days: number;
  /** Scan dini hari yang dihitung untuk hari sebelumnya */
  carried_over_scans: number;
  /** Scan dini hari yang dibuang karena hari sebelumnya di luar rentang file */
  dropped_scans: number;
  conflict_count: number;
  /** Jumlah K yang melebihi batas hari karyawan Casual (peringatan saja) */
  k_over_limit: number;
  /** Hari tanpa scan yang menjadi L karena Jadwal Kerja libur (semua jadwal tersimpan, termasuk Draf) */
  l_days_from_schedule: number;
  /** Jumlah sel bertanda night_scan_no_schedule (selalu dikirim, 0 bila tidak ada) */
  night_scan_no_schedule: number;
}

/** Isi `data` GET /api/fingerprint-conversions/{id}/preview. */
export interface PreviewResult {
  summary: PreviewSummary;
  /** SELURUH tanggal periode, "YYYY-MM-DD" (juga tanggal di luar rentang file, selnya bertanda outside_file) */
  dates: string[];
  rows: PreviewRow[];
  meta: PageMeta;
}

/** Saringan "Semua tanda" di pratinjau (server tidak menerima outside_file). */
export type PreviewFlagFilter = "" | Exclude<PreviewCellFlag, "outside_file">;

export interface PreviewQuery {
  search?: string;
  sub_unit_id?: string;
  flag?: PreviewFlagFilter;
  page?: number;
  per_page?: number;
}

/** Isi `data` POST /api/fingerprint-conversions/{id}/cancel-apply. */
export interface CancelApplyResult {
  restored_days: number;
  skipped_days: number;
  /** Konversi lama yang kembali "Diterapkan" karena datanya ikut dipulihkan; null = tidak ada */
  reactivated: { id: string; file_name: string } | null;
  /** SEMUA konversi yang kembali Diterapkan */
  reactivated_conversions: { id: string; file_name: string }[];
}
