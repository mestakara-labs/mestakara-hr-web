/**
 * ATURAN ABSENSI karyawan Casual & Daily Worker.
 *
 *   Kode  Arti            Dibayar?
 *   K     Kerja           ya   (juga dasar uang makan)
 *   DW    Daily Worker    tidak — hanya alat bantu admin (hari lebih untuk Casual yang dibatasi; dibayar lewat Lembur DW)
 *   I     Izin            tidak
 *   S     Sakit           tidak
 *   M     Mangkir         tidak
 *   C     Cuti            tidak
 *   L     Libur           tidak
 *   (kosong)              tidak masuk, tidak dibayar
 *
 * Absensi dipisah per KATEGORI KARYAWAN (tab di halaman Unggah Absensi):
 *   Karyawan Casual        Daftar Hadir (semua kode) + Lembur Reguler + Lembur DW
 *   Karyawan Daily Worker  Daftar Hadir TANPA kode DW (tanpa batas hari kerja) + Lembur Reguler; tidak ada Lembur DW
 * Istilah: "Daily Worker" = kategori karyawan; "DW" = kode hari ke-21 dst / Lembur DW milik Casual.
 */
import { roleLabel } from "@/features/auth";

import type {
  AttendanceImportRow,
  AttendanceImportType,
  AttendanceDayReference,
  AttendanceSource,
  EmployeeCategory,
  LastEditor,
} from "./attendance";

/** Satu kode daftar hadir. */
export interface AttendanceCodeInfo {
  code: "K" | "DW" | "I" | "S" | "M" | "C" | "L";
  label: string;
  /** Hanya K yang dibayar */
  isPaid: boolean;
  /** Warna sel kalender (kelas tema) */
  className: string;
}

/** Semua kode, urut seperti kolom jumlah di template. */
export const ATTENDANCE_CODES: AttendanceCodeInfo[] = [
  { code: "K", label: "Kerja", isPaid: true, className: "bg-brand-subtle text-fg-brand" },
  { code: "DW", label: "Daily Worker", isPaid: false, className: "bg-info-subtle text-fg-info" },
  { code: "I", label: "Izin", isPaid: false, className: "bg-warning-subtle text-fg-warning" },
  { code: "S", label: "Sakit", isPaid: false, className: "bg-warning-subtle text-fg-warning" },
  { code: "M", label: "Mangkir", isPaid: false, className: "bg-danger-subtle text-fg-danger" },
  { code: "C", label: "Cuti", isPaid: false, className: "bg-subtle text-fg-secondary" },
  { code: "L", label: "Libur", isPaid: false, className: "bg-subtle text-fg-tertiary" },
];

/** Info satu kode; undefined kalau kode tidak dikenal / kosong. */
export function findAttendanceCode(code: string | null): AttendanceCodeInfo | undefined {
  return ATTENDANCE_CODES.find((item) => item.code === code);
}

/** Konfigurasi satu jenis unggahan (= satu tab di halaman Unggah Absensi). */
export interface AttendanceImportConfig {
  type: AttendanceImportType;
  /** Judul tab & kotak unggah */
  title: string;
  /** Judul kotak unggah kalau beda dengan judul tab, mis. "Lembur Reguler Karyawan Tetap & PKWT" */
  cardTitle?: string;
  /** Alamat tab di URL, mis. "?tab=lembur-dw" */
  tab: string;
  /** Penjelasan singkat di kotak unggah */
  description: string;
  /** Satuan jumlah baris, mis. "karyawan" atau "baris lembur" */
  rowUnit: string;
}

/** Daftar Hadir karyawan Casual (semua kode). */
const DAFTAR_HADIR_CASUAL: AttendanceImportConfig = {
  type: "daftar_hadir",
  title: "Daftar Hadir",
  tab: "daftar-hadir",
  description: "Satu kode per tanggal: K, DW, I, S, M, C, L. Hanya K yang dibayar; sel kosong = tidak masuk.",
  rowUnit: "karyawan",
};

/** Daftar Hadir karyawan Daily Worker (tanpa kode DW). */
const DAFTAR_HADIR_DAILY_WORKER: AttendanceImportConfig = {
  ...DAFTAR_HADIR_CASUAL,
  description: "Satu kode per tanggal: K, I, S, M, C, L (kode DW tidak dipakai). Hanya K yang dibayar; sel kosong = tidak masuk.",
};

/** Lembur Reguler (karyawan Casual & Daily Worker). */
const LEMBUR_REGULER: AttendanceImportConfig = {
  type: "lembur_reguler",
  title: "Lembur Reguler",
  tab: "lembur-reguler",
  description: "Satu baris = satu karyawan, satu tanggal, satu rentang jam, beserta uraian pekerjaan.",
  rowUnit: "baris lembur",
};

/** Lembur Reguler karyawan Tetap & PKWT (template terpisah; tidak ada Lembur DW). */
const LEMBUR_REGULER_PERMANENT: AttendanceImportConfig = {
  ...LEMBUR_REGULER,
  cardTitle: "Lembur Reguler Karyawan Tetap & PKWT",
  description:
    "Satu baris = satu karyawan, satu tanggal, satu rentang jam, beserta uraian pekerjaan. Karyawan Tetap & PKWT hanya memakai lembur reguler (tidak ada Lembur DW). Lembur yang disetujui dari aplikasi mobile masuk otomatis bersumber Mobile; unggahan menggantinya untuk karyawan yang ada di file.",
};

/** Lembur DW (hanya karyawan Casual). */
const LEMBUR_DW: AttendanceImportConfig = {
  type: "lembur_dw",
  title: "Lembur DW",
  tab: "lembur-dw",
  description:
    "Lembur pengganti hari DW. Susunan barisnya sama dengan Lembur Reguler. Unggahan menggantikan semua baris Excel & hasil rekomendasi; baris manual & mobile karyawan yang ada di file juga diganti (disimpan sebagai referensi).",
  rowUnit: "baris lembur",
};

/** Satu kategori karyawan = satu tab besar di halaman Unggah Absensi. */
export interface EmployeeCategoryConfig {
  /** Nilai yang dikirim ke backend (`employee_category`) */
  value: EmployeeCategory;
  /** Judul tab, mis. "Karyawan Casual" */
  label: string;
  /** Status Karyawan di data karyawan yang masuk kategori ini, mis. ["Karyawan Casual"] */
  employmentStatuses: string[];
  /** Alamat tab di URL, mis. "?kategori=daily-worker" */
  slug: string;
  /** Jenis unggahan kategori ini, urut seperti tab kecil */
  imports: AttendanceImportConfig[];
  /** Kode daftar hadir yang boleh dipakai */
  codes: AttendanceCodeInfo[];
  /** true = punya kode DW & Lembur DW (hanya Casual). Lembur Reguler ada di kedua kategori. */
  hasDwOvertime: boolean;
}

export const EMPLOYEE_CATEGORIES: EmployeeCategoryConfig[] = [
  {
    value: "casual",
    label: "Karyawan Casual",
    employmentStatuses: ["Karyawan Casual"],
    slug: "casual",
    imports: [DAFTAR_HADIR_CASUAL, LEMBUR_REGULER, LEMBUR_DW],
    codes: ATTENDANCE_CODES,
    hasDwOvertime: true,
  },
  {
    value: "daily_worker",
    label: "Karyawan Daily Worker",
    employmentStatuses: ["Karyawan Daily Worker"],
    slug: "daily-worker",
    imports: [DAFTAR_HADIR_DAILY_WORKER, LEMBUR_REGULER],
    codes: ATTENDANCE_CODES.filter((item) => item.code !== "DW"),
    hasDwOvertime: false,
  },
];

/** Karyawan Tetap & PKWT: hanya di Unggah Lembur, hanya Lembur Reguler (upahnya belum dihitung di aplikasi ini). */
export const PERMANENT_PKWT_CATEGORY: EmployeeCategoryConfig = {
  value: "permanent_pkwt",
  label: "Karyawan Tetap & PKWT",
  employmentStatuses: ["Karyawan Tetap", "Karyawan PKWT"],
  slug: "tetap-pkwt",
  imports: [LEMBUR_REGULER_PERMANENT],
  codes: [],
  hasDwOvertime: false,
};

/** Karyawan Tetap / PKWT? (status kepegawaian dari backend, mis. "Karyawan Tetap") */
export function isPermanentStatus(employmentStatus: string | null | undefined): boolean {
  return PERMANENT_PKWT_CATEGORY.employmentStatuses.includes(employmentStatus ?? "");
}

/**
 * Identitas karyawan di tabel lembur: Karyawan Tetap & PKWT memakai NIK (seperti template unggahannya),
 * Casual & Daily Worker memakai No. Registrasi.
 */
export function employeeIdentifier(employee: {
  registration_number: string | null;
  nik?: string | null;
  employment_status: string;
}): string {
  return isPermanentStatus(employee.employment_status)
    ? (employee.nik ?? "tanpa NIK")
    : (employee.registration_number ?? "tanpa No. Registrasi");
}

/**
 * Tab besar per halaman, urut kiri ke kanan:
 *   Unggah Absensi: Casual | Daily Worker
 *   Unggah Lembur : Tetap & PKWT | Casual | Daily Worker
 */
export function categoriesForPage(isOvertime: boolean): EmployeeCategoryConfig[] {
  return isOvertime ? [PERMANENT_PKWT_CATEGORY, ...EMPLOYEE_CATEGORIES] : EMPLOYEE_CATEGORIES;
}

/** Kategori dari alamat; tidak dikenal / kosong (alamat lama) -> tab besar pertama halaman itu. */
export function findCategoryBySlug(slug: string | null, isOvertime = false): EmployeeCategoryConfig {
  const categories = categoriesForPage(isOvertime);
  return categories.find((item) => item.slug === slug) ?? categories[0];
}

/** Jenis unggahan dari alamat tab di dalam satu kategori; tab tidak dikenal -> Daftar Hadir. */
export function findImportByTab(category: EmployeeCategoryConfig, tab: string | null): AttendanceImportConfig {
  return category.imports.find((item) => item.tab === tab) ?? category.imports[0];
}

/** Nama asal data untuk ditampilkan. */
export const SOURCE_LABELS: Record<AttendanceSource, string> = {
  import_excel: "Excel",
  finger_print: "Finger Print",
  mobile: "Mobile",
  supervisor: "Atasan (Mobile)",
  manual: "Manual",
  rekomendasi_sistem: "Rekomendasi",
};

/**
 * Referensi satu tanggal (data sumber lain yang diganti data lebih baru) dalam satu baris:
 *   [{ source: "mobile", status_code: "K" }, { source: "finger_print", status_code: null }]
 *     -> 'Mobile "K" · Finger Print "kosong"'
 */
export function describeReferences(references: AttendanceDayReference[] | undefined): string | null {
  if (!references?.length) return null;
  return references
    .map((item) => `${SOURCE_LABELS[item.source] ?? item.source} "${item.status_code ?? "kosong"}"`)
    .join(" · ");
}

/** Menit -> "1 jam 30 menit", "45 menit", "2 jam". */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} menit`;
  return rest === 0 ? `${hours} jam` : `${hours} jam ${rest} menit`;
}

/** Menit -> jam berkoma: 90 -> "1,5". */
export function minutesToHours(minutes: number): string {
  return (minutes / 60).toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

/** Baris dari sub unit lain yang HANYA salah karena itu: dilewati saat simpan, tidak menghalangi. */
export function isSkippedOutsideRow(row: AttendanceImportRow): boolean {
  return row.outside_sub_unit === true && row.errors.length === 1;
}

/** Baris salah yang menghalangi simpan (baris sub unit lain tidak dihitung). */
export function blockingRowCount(rows: AttendanceImportRow[]): number {
  return rows.filter((row) => row.status === "salah" && !isSkippedOutsideRow(row)).length;
}

/** Penyimpan terakhir sebagai teks: "Rina (Admin Sub Unit · Gunung Mas)" / "Budi (Superadmin)". */
export function describeEditor(editor: LastEditor): string {
  return `${editor.name} (${[roleLabel(editor.role), editor.sub_unit_name].filter(Boolean).join(" · ")})`;
}
