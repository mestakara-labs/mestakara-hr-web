/**
 * ATURAN & LABEL KONVERSI FINGER PRINT (fungsi murni, tanpa React).
 *
 * Isinya: langkah wizard, alamat halaman, pilihan kelompok, label status / hasil pencocokan / cara cocok,
 * aturan file, format teks jam & periode, dan logika "pemetaan manual yang belum disimpan" di langkah 2.
 */
import { MONTH_NAMES } from "@/lib/date";
import type { FileRule } from "@/lib/file-rules";

import type {
  ConversionCategory,
  ConversionTargetCategory,
  FingerprintConversion,
  MatchEmployee,
  MatchResult,
  MatchRow,
  PreviewCell,
} from "./fingerprint-conversion";
import type { MappingItemPayload, MatchMethod } from "./machine-id-mapping";

// ---------------------------------------------------------------------------
// Alamat halaman & langkah wizard
// ---------------------------------------------------------------------------

/** Halaman menu (tab Riwayat Konversi & Pemetaan ID Mesin). */
export const CONVERSION_MENU_URL = "/dashboard/kehadiran/konversi-finger-print";

/** Halaman wizard Konversi File Baru. */
export const CONVERSION_WIZARD_URL = `${CONVERSION_MENU_URL}/baru`;

/** Alamat tab Pemetaan ID Mesin; `fresh` = datang dari toast "pemetaan tersimpan" (alert sukses tampil). */
export function mappingTabUrl(fresh?: { count: number; conversionId: string }): string {
  if (!fresh) return `${CONVERSION_MENU_URL}?tab=pemetaan`;
  return `${CONVERSION_MENU_URL}?tab=pemetaan&baru=${fresh.count}&konversi=${fresh.conversionId}`;
}

/** Alamat satu langkah wizard, mis. wizardUrl("konv-3", 2) -> ".../baru?id=konv-3&langkah=2". */
export function wizardUrl(id: string, step: WizardStep): string {
  return `${CONVERSION_WIZARD_URL}?id=${encodeURIComponent(id)}&langkah=${step}`;
}

/** Judul langkah wizard, urut dari langkah 1. */
export const CONVERSION_STEPS = ["Unggah File", "Cocokkan Karyawan", "Pratinjau Daftar Hadir", "Terapkan"];

export type WizardStep = 1 | 2 | 3 | 4;

/** Langkah dari alamat (?langkah=); tidak dikenal -> 1. */
export function parseWizardStep(text: string | null): WizardStep {
  const step = Number(text);
  return step === 2 || step === 3 || step === 4 ? step : 1;
}

/** Langkah yang dibuka tombol "Lanjutkan" / "Lihat" di Riwayat Konversi. */
export function resumeStepOf(conversion: FingerprintConversion): WizardStep {
  if (conversion.status === "applied") return 4;
  if (conversion.status === "superseded") return 3;
  return 2;
}

// ---------------------------------------------------------------------------
// Pilihan & label
// ---------------------------------------------------------------------------

/** Kelompok Daftar Hadir yang bisa dipilih. */
export const CONVERSION_CATEGORIES: { value: ConversionCategory; label: string }[] = [
  { value: "casual", label: "Karyawan Casual" },
  { value: "daily_worker", label: "Daily Worker" },
  { value: "all", label: "Semua karyawan (Casual & Daily Worker)" },
];

/** Label pendek untuk unduhan per kategori. */
const TARGET_LABELS: Record<ConversionTargetCategory, string> = {
  casual: "Karyawan Casual",
  daily_worker: "Daily Worker",
};

/**
 * Unduhan hasil Excel: satu file per kategori, supaya tiap file bisa langsung diunggah ulang di Unggah Absensi.
 *   casual       -> [Casual]
 *   all          -> [Casual, Daily Worker]   (dua file, keputusan owner)
 * `param` = nilai `employee_category` yang dikirim ke ekspor; null = tidak perlu (konversi satu kategori).
 */
export function exportTargetsOf(category: ConversionCategory): { param: ConversionTargetCategory | null; label: string }[] {
  if (category === "all") {
    return (["casual", "daily_worker"] as const).map((value) => ({ param: value, label: TARGET_LABELS[value] }));
  }
  return [{ param: null, label: TARGET_LABELS[category] }];
}

export function categoryLabel(value: ConversionCategory): string {
  return CONVERSION_CATEGORIES.find((item) => item.value === value)?.label ?? value;
}

export type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral";

/** Status tampilan di Riwayat Konversi (draf yang masih perlu dicocokkan dibedakan). */
export function conversionStatusOf(conversion: Pick<FingerprintConversion, "status" | "needs_action">): {
  label: string;
  tone: BadgeTone;
} {
  if (conversion.status === "applied") return { label: "Diterapkan", tone: "success" };
  if (conversion.status === "superseded") return { label: "Tergantikan", tone: "neutral" };
  return conversion.needs_action ? { label: "Perlu Dicocokkan", tone: "warning" } : { label: "Draf", tone: "neutral" };
}

/** Kelompok hasil pencocokan = pil saringan di langkah 2. */
export type MatchGroup = "action" | "matched" | "skipped";

export const MATCH_RESULT_INFO: Record<MatchResult, { label: string; tone: BadgeTone; group: MatchGroup }> = {
  auto_registration: { label: "Cocok (No. Registrasi)", tone: "success", group: "matched" },
  saved_mapping: { label: "Pasangan manual", tone: "info", group: "matched" },
  name_mismatch: { label: "Nama berbeda", tone: "warning", group: "action" },
  unknown: { label: "ID tidak dikenal", tone: "danger", group: "action" },
  ignored: { label: "Diabaikan", tone: "neutral", group: "skipped" },
  skipped_no_scan: { label: "Tanpa scan · dilewati", tone: "neutral", group: "skipped" },
  skipped_not_in_category: { label: "Bukan kelompok ini · dilewati", tone: "neutral", group: "skipped" },
  skipped_out_of_scope: { label: "Di luar karyawan dikelola", tone: "neutral", group: "skipped" },
};

export const MATCH_METHOD_INFO: Record<MatchMethod, { label: string; pendingNote: string; tone: BadgeTone }> = {
  manual_picked: { label: "Manual · dipilih", pendingNote: "Dipilih manual", tone: "warning" },
  manual_name_confirmed: { label: "Manual · nama dikonfirmasi", pendingNote: "Nama berbeda, dikonfirmasi", tone: "warning" },
  ignored: { label: "Diabaikan", pendingNote: "Diabaikan", tone: "neutral" },
};

/** Format file yang diterima (ekspor mesin "Daftar Catatan", satu sheet). */
export const FINGERPRINT_FILE_RULE: FileRule = {
  label: "File finger print",
  extensions: ["xlsx", "xls", "csv"],
  maxSizeMB: 10,
};

// ---------------------------------------------------------------------------
// Format teks
// ---------------------------------------------------------------------------

/** "HH:MM" -> "HH.MM" (penulisan jam EYD). */
export function formatTime(time: string): string {
  return time.replace(":", ".");
}

/** Daftar jam -> "06.52 · 14.07"; kosong -> "-". */
export function formatTimes(times: string[]): string {
  return times.length ? times.map(formatTime).join(" · ") : "-";
}

/** "2026-10-01" -> "01/10/2026" (seperti di file mesin). */
export function formatSlashDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

/** Rentang file: "01/10/2026 ~ 31/10/2026". */
export function formatFilePeriod(start: string, end: string): string {
  return `${formatSlashDate(start)} ~ ${formatSlashDate(end)}`;
}

/** "2026-10" -> "Oktober 2026". */
export function formatPeriod(period: string): string {
  const [year, month] = period.split("-").map(Number);
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

/** "2026-10" -> "Oktober 2026 (01–31 Okt)". */
export function formatPeriodRange(period: string): string {
  const [year, month] = period.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return `${formatPeriod(period)} (01–${lastDay} ${MONTH_NAMES[month - 1].slice(0, 3)})`;
}

/** Angka dengan pemisah ribuan titik: 4906 -> "4.906". */
export function formatCount(value: number): string {
  return value.toLocaleString("id-ID");
}

/** Hari & tanggal pendek dari "YYYY-MM-DD": "Sab, 3 Okt". */
export function formatShortDay(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const weekday = new Date(year, month - 1, day).toLocaleDateString("id-ID", { weekday: "short" });
  return `${weekday}, ${day} ${MONTH_NAMES[month - 1].slice(0, 3)}`;
}

/** Nama hari singkat 3 huruf untuk kepala kolom tanggal: "Kam". */
export function weekdayShort(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("id-ID", { weekday: "short" }).slice(0, 3);
}

// ---------------------------------------------------------------------------
// Sel pratinjau
// ---------------------------------------------------------------------------

/**
 * Tampilan satu sel pratinjau:
 *   K   hijau   = ada scan (dari mesin)
 *   K•  biru    = sudah K dari aplikasi mobile (sama)
 *   K bergaris oranye = mengganti kode dari pengajuan / mobile / manual (data lama jadi referensi)
 *   K?  kuning  = scan dini hari tanpa jadwal shift malam hari sebelumnya (peringatan, tetap K)
 *   L   abu-abu = libur dari jadwal
 *   kosong      = tidak ada scan
 */
export type CellTone = "work" | "mobile" | "conflict" | "off" | "empty" | "check" | "outside";

export function cellToneOf(cell: PreviewCell): CellTone {
  if (cell.flag === "outside_file") return "outside";
  if (cell.flag === "conflict") return "conflict";
  if (cell.flag === "from_mobile") return "mobile";
  if (cell.flag === "night_scan_no_schedule") return "check";
  if (!cell.code) return "empty";
  if (cell.code === "L") return "off";
  return "work";
}

/** Legenda di bawah grid pratinjau. */
export const CELL_LEGEND: { tone: CellTone; code: string; label: string }[] = [
  { tone: "work", code: "K", label: "K = ada scan" },
  { tone: "mobile", code: "K", label: "K • = sudah dari aplikasi mobile" },
  { tone: "conflict", code: "K", label: "Mengganti kode dari pengajuan/mobile/manual (data lama jadi referensi)" },
  { tone: "off", code: "L", label: "L = tanpa scan & jadwal libur (ikut diterapkan)" },
  { tone: "empty", code: "", label: "Kosong = tidak ada scan" },
  { tone: "check", code: "K", label: "K ? = scan dini hari tanpa jadwal shift malam kemarin, periksa" },
  { tone: "outside", code: "", label: "Abu-abu = di luar rentang file finger print (tidak diubah)" },
];

/** Tooltip sel / kolom tanggal di luar rentang file. */
export const OUTSIDE_FILE_HINT = "Di luar rentang file finger print (tidak diubah)";

/**
 * Keterangan di atas grid bila file hanya mencakup sebagian periode; null = file mencakup seluruh periode.
 *   akhir saja   "File hanya sampai 27/11/2026; tanggal 28–30 dibiarkan kosong."
 *   awal saja    "File mulai 05/11/2026; tanggal 1–4 dibiarkan kosong."
 *   keduanya     "File hanya 05/11/2026 ~ 27/11/2026; tanggal 1–4 dan 28–30 dibiarkan kosong."
 * "Dibiarkan kosong" = tidak diubah; isi yang sudah ada dari sumber lain tetap tampil.
 */
export function partialFileNote(dates: string[], fileStart: string, fileEnd: string): string | null {
  if (dates.length === 0) return null;
  const day = (date: string) => Number(date.slice(8, 10));
  const span = (from: number, to: number) => (from === to ? `${from}` : `${from}–${to}`);
  const first = dates[0];
  const last = dates[dates.length - 1];
  const before = fileStart > first ? span(day(first), day(fileStart) - 1) : null;
  const after = fileEnd < last ? span(day(fileEnd) + 1, day(last)) : null;
  if (before && after) return `File hanya ${formatFilePeriod(fileStart, fileEnd)}; tanggal ${before} dan ${after} dibiarkan kosong.`;
  if (after) return `File hanya sampai ${formatSlashDate(fileEnd)}; tanggal ${after} dibiarkan kosong.`;
  if (before) return `File mulai ${formatSlashDate(fileStart)}; tanggal ${before} dibiarkan kosong.`;
  return null;
}

/** Nama asal kode di popover sel. */
export const CELL_SOURCE_LABEL: Record<string, string> = {
  finger_print: "Finger Print",
  import_excel: "Unggah Excel",
  mobile: "Aplikasi mobile",
  supervisor: "Absen oleh atasan",
  manual: "Koreksi manual",
};

// ---------------------------------------------------------------------------
// Langkah 2: pemetaan manual yang BELUM disimpan
// ---------------------------------------------------------------------------

/** Pilihan admin untuk satu ID mesin (Benar / Ganti / Pilih / Abaikan), belum disimpan ke server. */
export interface PendingMapping {
  machine_id: string;
  machine_name: string;
  employee: MatchEmployee | null;
  method: MatchMethod;
}

/** Pilihan per ID mesin. */
export type PendingMappings = Record<string, PendingMapping>;

/** Rincian bilah oranye: "1 nama berbeda dikonfirmasi · 1 karyawan dipilih · 1 ID diabaikan". */
export function describePending(pending: PendingMappings): string {
  const items = Object.values(pending);
  const count = (method: MatchMethod) => items.filter((item) => item.method === method).length;
  return [
    [count("manual_name_confirmed"), "nama berbeda dikonfirmasi"],
    [count("manual_picked"), "karyawan dipilih"],
    [count("ignored"), "ID diabaikan"],
  ]
    .filter(([value]) => Number(value) > 0)
    .map(([value, text]) => `${value} ${text}`)
    .join(" · ");
}

/** Isi POST /machine-id-mappings/bulk dari pilihan yang belum disimpan. */
export function toMappingItems(pending: PendingMappings): MappingItemPayload[] {
  return Object.values(pending).map((item) => ({
    machine_id: item.machine_id,
    machine_name: item.machine_name,
    employee_id: item.employee?.id ?? null,
    match_method: item.method,
  }));
}

/** Kelompok pil sebuah baris, dengan memperhitungkan pilihan yang belum disimpan (tetap di "Perlu Tindakan"). */
export function matchGroupOf(row: MatchRow, pending: PendingMappings): MatchGroup {
  if (pending[row.machine_id]) return "action";
  return MATCH_RESULT_INFO[row.result].group;
}

/**
 * Urutan baris: yang perlu tindakan di atas (nama berbeda, lalu ID tidak dikenal), lalu cocok, lalu dilewati;
 * di dalam kelompok yang sama diurutkan menurut ID mesin.
 */
export function sortMatchRows(rows: MatchRow[]): MatchRow[] {
  const order: Record<MatchResult, number> = {
    name_mismatch: 0,
    unknown: 1,
    saved_mapping: 2,
    auto_registration: 3,
    ignored: 4,
    skipped_not_in_category: 5,
    skipped_out_of_scope: 6,
    skipped_no_scan: 7,
  };
  return [...rows].sort(
    (a, b) => order[a.result] - order[b.result] || a.machine_id.localeCompare(b.machine_id, "id", { numeric: true }),
  );
}
