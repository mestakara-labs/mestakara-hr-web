/**
 * ABSENSI karyawan Casual & Daily Worker (Tahap 2 Presensi & Upah):
 *   - DAFTAR HADIR : satu kode per karyawan per tanggal (K, DW, I, S, M, C, L; kosong = tidak masuk)
 *   - LEMBUR       : satu baris per karyawan, per tanggal, per rentang jam — jenis "reguler" atau "dw"
 *
 * Data bisa datang dari unggah Excel, Konversi Finger Print, aplikasi mobile, atau koreksi manual admin.
 * TANPA PRIORITAS SUMBER (keputusan owner 1 Des 2026): yang berlaku DATA TERAKHIR dari metode apa pun (unggah Excel,
 * Konversi Finger Print, aplikasi mobile, atasan, koreksi manual, pengajuan). Unggah file mengganti data karyawan yang
 * ada di file (sel / tanggal kosong = dikosongkan). Data sumber lain yang diganti TIDAK dihapus: disimpan sebagai
 * REFERENSI (lihat AttendanceReplacement, AttendanceDayReference, EmployeeAttendanceDetail.replaced_overtime).
 * Arti kode & jenis unggahan ada di src/lib/attendance-rules.ts.
 */

/** Jenis unggahan = tab kecil di halaman Unggah Absensi (lembur hanya untuk Casual). */
export type AttendanceImportType = "daftar_hadir" | "lembur_reguler" | "lembur_dw";

/**
 * Kategori karyawan = tab besar di halaman Unggah Absensi / Unggah Lembur; dikirim sebagai `employee_category` ke status
 * unggahan, template, periksa/simpan unggahan, dan rekap daftar hadir.
 * "permanent_pkwt" (Karyawan Tetap & PKWT) hanya di Unggah Lembur, dan hanya Lembur Reguler.
 */
export type EmployeeCategory = "permanent_pkwt" | "casual" | "daily_worker";

/**
 * Asal data satu tanggal / satu lembur. "finger_print" = hasil Konversi Finger Print (hanya daftar hadir),
 * "supervisor" = diabsenkan atasan lewat aplikasi mobile. Semua sumber setara: data terakhir yang berlaku.
 */
export type AttendanceSource = "import_excel" | "finger_print" | "mobile" | "supervisor" | "manual" | "rekomendasi_sistem";

// ---------------------------------------------------------------------------
// Status unggahan per periode (GET /api/attendance-imports?period=)
// ---------------------------------------------------------------------------

/** Satu kali unggah file. */
export interface AttendanceImportBatch {
  id: string;
  file_name: string;
  /** Nama user yang mengunggah */
  uploaded_by: string | null;
  /** Waktu unggah (ISO) */
  created_at: string;
  total_rows: number;
  created_count: number;
  updated_count: number;
  deleted_count: number;
  skipped_count: number;
  /**
   * Jumlah tanggal (daftar hadir) / baris lembur dari finger print, mobile, atau koreksi manual yang DIGANTI unggahan
   * ini (disimpan sebagai referensi). Backend lama: tidak dikirim.
   */
  replaced_count?: number;
  /** "aktif" = data yang berlaku sekarang; "diganti" = sudah digantikan unggahan berikutnya */
  status?: string;
}

/** Status satu jenis unggahan pada periode itu. */
export interface AttendanceImportSection {
  import_type: AttendanceImportType;
  /** Unggahan yang berlaku. null = belum pernah diunggah. */
  active_batch: AttendanceImportBatch | null;
  /** Semua unggahan, terbaru dulu */
  batches: AttendanceImportBatch[];
  /** Jumlah data SEMUA sumber (Excel, mobile, manual, rekomendasi): karyawan berkode / baris lembur */
  entry_count: number;
}

/** Isi `data` dari GET /api/attendance-imports?period=YYYY-MM. */
export interface AttendanceImportStatus {
  period: string;
  /** "dikunci" = upah periode ini sudah dikunci; unggah & koreksi tidak bisa lagi */
  period_status: "draf" | "dikunci";
  sections: AttendanceImportSection[];
}

// ---------------------------------------------------------------------------
// Pratinjau unggahan (POST /api/attendance-imports/preview)
// ---------------------------------------------------------------------------

/** Pesan untuk satu kolom, mis. { column: "Tanggal 5", message: "Kode tidak dikenal" }. */
export interface ColumnMessage {
  column: string;
  message: string;
}

/**
 * Data tersimpan dari sumber selain Excel (finger print, mobile, atasan, koreksi manual, rekomendasi) yang AKAN
 * DIGANTI isi file. Data lama tidak dihapus, disimpan sebagai referensi.
 *   Daftar hadir: satu tanggal yang kodenya berbeda, mis. Mobile "K" -> file "kosong".
 *   Lembur:       satu baris lembur tersimpan karyawan itu yang diganti, mis. Mobile "17.00–19.00" -> file null.
 */
export interface AttendanceReplacement {
  date: string;
  current_source: AttendanceSource;
  /** Daftar hadir: kode ("K"; null = kosong). Lembur: rentang jam "17:00–19:00". */
  current_value: string | null;
  /** Daftar hadir: kode di file (null = kosong). Lembur: selalu null (baris file dihitung sendiri). */
  file_value: string | null;
}

/** Hasil pemeriksaan satu baris file. */
export interface AttendanceImportRow {
  /** Nomor baris di file Excel */
  row: number;
  employee_id: string | null;
  registration_number: string | null;
  /** NIK karyawan; identitas baris di template Lembur Reguler Karyawan Tetap & PKWT */
  nik?: string | null;
  name: string | null;
  status: "benar" | "peringatan" | "salah";
  errors: ColumnMessage[];
  warnings: ColumnMessage[];
  /** Data sumber lain yang akan diganti baris ini. Backend lama: tidak dikirim. */
  replacements?: AttendanceReplacement[];
  /**
   * true = karyawan tidak bertugas di sub unit akun (Admin Sub Unit) selama periode itu. Baris ini
   * dilewati saat menyimpan (ditolak per baris), TIDAK menggagalkan unggahan.
   */
  outside_sub_unit?: boolean;
}

/** Isi `data` dari POST /api/attendance-imports/preview. */
export interface AttendanceImportPreview {
  summary: {
    total_rows: number;
    invalid: number;
    warnings: number;
    /** Jumlah data sumber lain yang akan diganti (lihat AttendanceReplacement). Backend lama: tidak dikirim. */
    replacements?: number;
    will_create: number;
    will_update: number;
    will_delete: number;
    unchanged: number;
  };
  rows: AttendanceImportRow[];
}

// ---------------------------------------------------------------------------
// Rekap & detail
// ---------------------------------------------------------------------------

/**
 * Identitas upah karyawan pada akhir periode (sama dengan kolom template unggahan):
 * Jabatan, Kelompok Upah (dari skema upah), Cost Center + uraiannya. null = belum ada / belum diatur.
 */
export interface AttendanceEmployeeWageInfo {
  position: string | null;
  /** Keterangan jabatan, mis. "F&B" (tampil "Supervisor (F&B)"). null = tidak ada. */
  position_description: string | null;
  payroll_group: { id: string; name: string } | null;
  cost_center: { id: string; code: string; name: string } | null;
}

/** Jumlah hari per kode, mis. { K: 20, DW: 2, I: 0, S: 1, M: 0, C: 0, L: 4 }. */
export type AttendanceCodeCounts = Record<"K" | "DW" | "I" | "S" | "M" | "C" | "L", number>;

/** Satu karyawan di rekap daftar hadir (GET /api/attendance-summaries?period=). */
export interface AttendanceSummaryRow extends AttendanceEmployeeWageInfo {
  /** Id karyawan */
  id: string;
  registration_number: string | null;
  /** NIK; identitas Karyawan Tetap & PKWT (pilihan karyawan di Tambah Lembur) */
  nik?: string | null;
  name: string;
  employment_status: string;
  sub_unit: { id: string; name: string; afdeling_code: string | null } | null;
  /** Objek penempatan jabatan utama. null = tanpa objek. */
  placement_object: { id: string; name: string } | null;
  codes: AttendanceCodeCounts;
  /** Hari ketika karyawan aktif tapi belum ada kodenya (= tidak masuk) */
  blank_days: number;
  regular_overtime: { entries: number; minutes: number };
  dw_overtime: { entries: number; minutes: number };
  /**
   * Jumlah tanggal periode ini yang punya referensi (data sumber lain yang diganti data lebih baru). Backend lama:
   * tidak dikirim.
   */
  replaced_count?: number;
  /** Peringatan singkat, mis. ["K melebihi batas 20 hari"] */
  warnings: string[];
}

/**
 * Akun yang terakhir menyimpan satu data absensi / lembur. Absensi & lembur tidak menyimpan riwayat,
 * jadi hanya penyimpan TERAKHIR yang tercatat.
 */
export interface LastEditor {
  id: string;
  name: string;
  /** "Admin SDM" atau "Admin Sub Unit" */
  role: string;
  /** Sub unit akun (Admin Sub Unit); null = Admin SDM */
  sub_unit_name: string | null;
}

/** Satu baris lembur (GET /api/overtime-entries?period=&type=). */
export interface OvertimeEntryRow extends AttendanceEmployeeWageInfo {
  id: string;
  date: string;
  /** "HH:MM" */
  start_time: string;
  end_time: string;
  duration_minutes: number;
  /** true = jam selesai keesokan harinya */
  crosses_midnight: boolean;
  description: string;
  source: AttendanceSource;
  /** Akun yang terakhir menyimpan. null = tanpa akun (mis. data lama / aplikasi mobile). */
  updated_by: LastEditor | null;
  /** Waktu perubahan terakhir (ISO, termasuk jam) */
  updated_at: string | null;
  /** `nik` = identitas Karyawan Tetap & PKWT (mereka ditampilkan dengan NIK, bukan No. Registrasi) */
  employee: { id: string; registration_number: string | null; nik?: string | null; name: string; employment_status: string };
  sub_unit: { id: string; name: string; afdeling_code: string | null } | null;
  /** Objek penempatan jabatan utama. null = tanpa objek. */
  placement_object: { id: string; name: string } | null;
  warnings: string[];
}

/**
 * Satu tanggal di detail absensi karyawan.
 * Absensi TIDAK menyimpan riwayat perubahan (datanya terlalu banyak); yang disimpan hanya
 * keadaan TERAKHIR: sumber, siapa yang terakhir mengubah, dan kapan.
 */
export interface AttendanceDayDetail {
  date: string;
  /** null = kosong (tidak masuk) */
  status_code: string | null;
  source: AttendanceSource | null;
  /** false = karyawan tidak aktif pada tanggal ini (belum masuk / sudah keluar) */
  is_active: boolean;
  /**
   * false = tanggal ini milik sub unit lain (Admin Sub Unit: karyawan sedang bertugas di sub unit lain);
   * isinya dikosongkan server dan tidak bisa dikoreksi. Admin SDM: selalu true.
   */
  is_accessible: boolean;
  notes: string | null;
  /** Akun yang terakhir menyimpan. null = tanpa akun (mis. data lama / aplikasi mobile). */
  updated_by: LastEditor | null;
  /** Waktu perubahan terakhir (ISO, termasuk jam) */
  updated_at: string | null;
  /**
   * REFERENSI: isi tanggal ini dari sumber lain yang diganti data yang lebih baru (unggahan, finger print, mobile,
   * koreksi manual, ...). Bukan data yang berlaku; hanya untuk dibandingkan. Kosong / tidak dikirim = tidak ada.
   */
  references?: AttendanceDayReference[];
}

/** Satu isi tanggal dari sumber lain yang diganti data yang lebih baru (disimpan sebagai referensi). */
export interface AttendanceDayReference {
  source: AttendanceSource;
  /** null = kosong */
  status_code: string | null;
  /** Akun yang menyimpan data itu. null = tanpa akun (aplikasi mobile / mesin). */
  recorded_by: LastEditor | null;
  /** Waktu data itu disimpan (ISO) */
  recorded_at: string | null;
  /** Waktu diganti (ISO) */
  replaced_at: string;
}

/** Satu lembur di detail absensi karyawan. */
export interface EmployeeOvertimeDetail {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  overtime_type: "reguler" | "dw";
  description: string;
  source: AttendanceSource;
  /** Akun yang terakhir menyimpan. null = tanpa akun (mis. data lama / aplikasi mobile). */
  updated_by: LastEditor | null;
  /** Waktu perubahan terakhir (ISO, termasuk jam) */
  updated_at: string | null;
}

/** Isi `data` dari GET /api/employees/{id}/attendance?period=. Tanpa riwayat perubahan (lihat AttendanceDayDetail). */
export interface EmployeeAttendanceDetail {
  days: AttendanceDayDetail[];
  overtime: EmployeeOvertimeDetail[];
  /**
   * REFERENSI: lembur yang diganti lembur lebih baru dari sumber lain (unggahan, mobile, koreksi manual). Tidak dihitung
   * di rekap & upah. Tidak dikirim = tidak ada.
   */
  replaced_overtime?: (EmployeeOvertimeDetail & { replaced_at: string })[];
}

/**
 * Ubah satu baris lembur (PUT /api/overtime-entries/{id}); hasilnya bersumber "manual".
 * Jam selesai lebih kecil dari jam mulai = lewat tengah malam.
 */
export interface OvertimeEntryChangePayload {
  date: string;
  /** "HH:MM" */
  start_time: string;
  end_time: string;
  description: string;
}

/** Tambah satu baris lembur manual (POST /api/overtime-entries). */
export interface OvertimeEntryCreatePayload extends OvertimeEntryChangePayload {
  period: string;
  employee_id: string;
  overtime_type: "reguler" | "dw";
}

/** Koreksi manual satu tanggal (PUT /api/employees/{id}/attendance). */
export interface AttendanceCorrectionPayload {
  date: string;
  /** null = kosongkan (tidak masuk) */
  status_code: string | null;
}
