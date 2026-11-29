/**
 * ATURAN KARYAWAN YANG DIKELOLA Admin Sub Unit.
 *
 *   - Bawaan: semua karyawan aktif di subunit akun tercentang.
 *   - Boleh hapus centang, atau menambah karyawan dari subunit lain.
 *   - Hanya karyawan aktif yang bisa dipilih (daftar pilihan dari server sudah hanya berisi karyawan aktif).
 *
 *   defaultManagedIds(options, "su-gm")          -> id semua karyawan aktif Gunung Mas
 *   countManaged(["a","b","x"], options, "su-gm") -> { total: 3, in_sub_unit: 2, other_sub_units: 1 }
 */
import type { AccountEmployeeOption, ManagedEmployeesSummary } from "./user-account";

/** Id semua karyawan (aktif) yang subunitnya sekarang = `subUnitId`. Kosong kalau subunit belum dipilih. */
export function defaultManagedIds(options: AccountEmployeeOption[], subUnitId: string): string[] {
  if (!subUnitId) return [];
  return options.filter((option) => option.employee.sub_unit?.id === subUnitId).map((option) => option.employee.id);
}

/** Hitung karyawan terpilih: total, dari subunit akun, dan dari subunit lain. */
export function countManaged(
  selectedIds: string[],
  options: AccountEmployeeOption[],
  subUnitId: string,
): ManagedEmployeesSummary {
  const selected = new Set(selectedIds);
  const inSubUnit = options.filter(
    (option) => selected.has(option.employee.id) && option.employee.sub_unit?.id === subUnitId,
  ).length;
  return { total: selected.size, in_sub_unit: inSubUnit, other_sub_units: selected.size - inSubUnit };
}

/**
 * Teks ringkas daftar dikelola:
 *   (50 = 48 + 2, "Agrowisata Gunung Mas") -> "50 karyawan · 48 dari Agrowisata Gunung Mas, 2 dari subunit lain"
 *   (48 = 48 + 0)                           -> "48 karyawan · semua dari Agrowisata Gunung Mas"
 */
export function managedSummaryText(summary: ManagedEmployeesSummary, subUnitName: string): string {
  if (summary.other_sub_units === 0) return `${summary.total} karyawan · semua dari ${subUnitName}`;
  return `${summary.total} karyawan · ${summary.in_sub_unit} dari ${subUnitName}, ${summary.other_sub_units} dari subunit lain`;
}

/**
 * Teks lencana jumlah terpilih di atas tabel:
 *   tambah akun: "46 dari 48 dipilih"   (+ " · 2 di luar subunit" kalau ada)
 *   edit       : "50 dipilih · 2 di luar subunit"
 */
export function managedBadgeText(summary: ManagedEmployeesSummary, subUnitTotal: number, isCreate: boolean): string {
  const main = isCreate ? `${summary.in_sub_unit} dari ${subUnitTotal} dipilih` : `${summary.total} dipilih`;
  return summary.other_sub_units > 0 ? `${main} · ${summary.other_sub_units} di luar subunit` : main;
}

/** Teks level BRM dari server -> angkanya: "BRM 3" / "BRM-3" -> 3; null / tidak dikenal -> null. */
export function brmLevelNumber(level: string | null): number | null {
  const digits = level?.match(/\d+/)?.[0];
  return digits ? Number(digits) : null;
}

/** Status karyawan versi pendek untuk tabel: "Karyawan Tetap" -> "Tetap", "Karyawan Daily Worker" -> "Daily Worker". */
export function shortEmploymentStatus(status: string | null): string {
  if (!status) return "-";
  return status.replace(/^Karyawan\s+/i, "");
}
