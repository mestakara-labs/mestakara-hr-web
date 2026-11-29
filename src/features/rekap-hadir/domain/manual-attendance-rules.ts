/**
 * ATURAN ABSEN MANUAL (tanpa React).
 *
 *   clockNote("07:20", { start: "07:00", ... })        -> { code: "late", minutes: 20, label: "Terlambat 20 menit" }
 *   clockNote("13:40", shift, "out")                     -> { code: "early_leave", minutes: 20, ... }
 *   reasonError("HP")                                    -> "Alasan minimal 5 karakter"
 */
import type { ClockType, ManualBlockReason, ManualShift, MemberStatus } from "./manual-attendance";

/** Toleransi terlambat bawaan (menit). Di backend diambil dari master Shift (`late_tolerance_minutes`). */
export const LATE_TOLERANCE_MINUTES = 10;

export const REASON_MIN = 5;
export const REASON_MAX = 500;

/**
 * Jawaban cepat untuk alasan (mengisi kotak teks; alasan tetap teks bebas, keputusan pemilik 23 Nov 2026).
 */
export const QUICK_REASONS = [
  "HP rusak atau hilang",
  "Tidak punya HP",
  "Gangguan sinyal",
  "Lupa absen",
  "Aplikasi bermasalah",
] as const;

export const CLOCK_TYPE_OPTIONS: { value: ClockType; label: string }[] = [
  { value: "in_out", label: "Masuk dan Pulang" },
  { value: "in_only", label: "Masuk Saja" },
  { value: "out_only", label: "Pulang Saja" },
];

export const BLOCK_REASON_LABEL: Record<ManualBlockReason, string> = {
  period_locked: "Periode upah tanggal ini sudah dikunci",
  outside_sub_unit: "Karyawan di luar subunit Anda",
  on_leave: "Sedang izin, sakit, atau cuti",
  already_complete: "Sudah absen masuk dan pulang",
};

export const MEMBER_STATUS_LABEL: Record<MemberStatus, string> = {
  not_clocked: "Belum absen",
  complete: "Sudah absen lengkap",
  clock_in_only: "Baru absen masuk",
  clock_out_only: "Baru absen pulang",
  on_leave: "Cuti (disetujui)",
  permit: "Izin (disetujui)",
  sick: "Sakit",
};

/** "07:20" -> 440 menit sejak tengah malam. */
function toMinutes(time: string): number {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

/** Keterangan jam masuk / pulang terhadap shift hari itu. null = jam kosong atau tidak ada shift. */
export function clockNote(
  time: string,
  shift: ManualShift | null,
  kind: "in" | "out" = "in",
): { code: "on_time" | "late" | "early_leave"; minutes: number; label: string } | null {
  if (!time || !shift) return null;
  if (kind === "in") {
    const late = toMinutes(time) - toMinutes(shift.start);
    return late > LATE_TOLERANCE_MINUTES
      ? { code: "late", minutes: late, label: `Terlambat ${late} menit` }
      : { code: "on_time", minutes: 0, label: "Tepat Waktu" };
  }
  const early = toMinutes(shift.end) - toMinutes(time);
  return early > 0
    ? { code: "early_leave", minutes: early, label: `Pulang cepat ${early} menit` }
    : { code: "on_time", minutes: 0, label: "Tepat Waktu" };
}

/** Pesan salah untuk alasan; undefined = benar. */
export function reasonError(reason: string): string | undefined {
  const length = reason.trim().length;
  if (length === 0) return "Alasan wajib diisi";
  if (length < REASON_MIN) return `Alasan minimal ${REASON_MIN} karakter`;
  if (length > REASON_MAX) return `Alasan maksimal ${REASON_MAX} karakter`;
  return undefined;
}

/** Jam masuk / pulang yang wajib diisi untuk jenis absen ini. */
export function needsClockIn(type: ClockType): boolean {
  return type !== "out_only";
}

export function needsClockOut(type: ClockType): boolean {
  return type !== "in_only";
}
