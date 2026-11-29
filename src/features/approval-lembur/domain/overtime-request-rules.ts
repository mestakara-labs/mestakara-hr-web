/**
 * ATURAN TAMPILAN APPROVAL LEMBUR (tanpa React). Perhitungan biaya TIDAK di sini (selalu dari server).
 *
 *   hoursLabel(150)          -> "2,5 jam"
 *   timeRangeLabel(range)    -> "14.00–17.00"
 */
import type { OvertimeQuery, OvertimeRequest, OvertimeStatus, OvertimeTimeRange } from "./overtime-request";

export const OVERTIME_PER_PAGE = 10;

/** Urutan bawaan tabel: permohonan terbaru dulu (keputusan pemilik). */
export const DEFAULT_OVERTIME_SORT = "-submitted_at";

export const OVERTIME_STATUS_OPTIONS: { value: OvertimeStatus; label: string; tone: "warning" | "info" | "success" | "danger" }[] = [
  { value: "pending_supervisor", label: "Menunggu Atasan", tone: "warning" },
  { value: "pending_hr", label: "Menunggu Verifikasi", tone: "info" },
  { value: "approved", label: "Disetujui", tone: "success" },
  { value: "rejected", label: "Ditolak", tone: "danger" },
];

/** Label status baris; disetujui dengan jam disesuaikan = "Disesuaikan". */
export function overtimeStatusBadge(request: Pick<OvertimeRequest, "status" | "is_adjusted">): { label: string; tone: "warning" | "info" | "success" | "danger" } {
  if (request.status === "approved" && request.is_adjusted) return { label: "Disesuaikan", tone: "info" };
  return OVERTIME_STATUS_OPTIONS.find((option) => option.value === request.status) ?? OVERTIME_STATUS_OPTIONS[0];
}

export const SUPERVISOR_DECISION_OPTIONS = [
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
  { value: "pending", label: "Belum memutuskan" },
];

/** Alasan penolakan (kode backend). */
export const REJECT_REASON_OPTIONS = [
  { value: "not_needed", label: "Lembur tidak diperlukan" },
  { value: "no_clock_out", label: "Tidak ada absen pulang" },
  { value: "too_late", label: "Diajukan melewati batas" },
  { value: "other", label: "Lainnya" },
];

/** Pilihan cepat alasan penyesuaian; "Lainnya" membuka teks bebas. Yang dikirim ke server = teksnya. */
export const ADJUSTMENT_REASONS = ["Melebihi jam absen pulang", "Melebihi batas jam lembur", "Pekerjaan selesai lebih cepat"] as const;
export const OTHER_REASON = "Lainnya";

/** Hanya lembur yang sudah disetujui atasan yang bisa disetujui / disesuaikan / ditolak Superadmin. */
export function canDecide(status: OvertimeStatus): boolean {
  return status === "pending_hr";
}

/** 150 -> "2,5 jam"; 0 -> "0 jam". */
export function hoursLabel(minutes: number | null | undefined): string {
  if (minutes == null) return "-";
  return `${(Math.round((minutes / 60) * 10) / 10).toLocaleString("id-ID")} jam`;
}

/** Selisih menit bertanda: -30 -> "−0,5 jam". */
export function signedHoursLabel(minutes: number): string {
  const text = hoursLabel(Math.abs(minutes));
  return minutes < 0 ? `−${text}` : minutes > 0 ? `+${text}` : text;
}

/** "14:00" -> "14.00". */
export const displayClock = (time: string | null | undefined) => (time ? time.replace(":", ".") : "-");

export function timeRangeLabel(range: Pick<OvertimeTimeRange, "start" | "end"> | null): string {
  return range ? `${displayClock(range.start)}–${displayClock(range.end)}` : "-";
}

/** Jam selesai melewati absen pulang? (jam "HH:MM" bisa dibandingkan sebagai teks) */
export function exceedsClockOut(end: string, clockOut: string | null): boolean {
  return clockOut !== null && end > clockOut;
}

/** 123500 -> "Rp123.500"; null (tanpa upah.kelola) -> "-". */
export function rupiahLabel(amount: number | null | undefined): string {
  return amount == null ? "-" : `Rp${amount.toLocaleString("id-ID")}`;
}

/** -8700 -> "−Rp8.700"; 0 -> "Rp0". */
export function signedRupiahLabel(amount: number | null | undefined): string {
  if (amount == null) return "-";
  return amount < 0 ? `−${rupiahLabel(-amount)}` : amount > 0 ? `+${rupiahLabel(amount)}` : rupiahLabel(0);
}

/**
 * Query untuk badge menu "Approval Lembur": SEMUA lembur Menunggu Verifikasi (tanpa rentang tanggal),
 * cukup 1 baris karena yang dibaca hanya `meta.total`.
 */
export const PENDING_HR_COUNT_QUERY: OvertimeQuery = {
  date_from: "",
  date_to: "",
  sub_unit_id: "",
  work_group_id: "",
  search: "",
  status: ["pending_hr"],
  employment_status: [],
  position_title: [],
  division_name: [],
  sub_unit_ids: [],
  placement_object_name: [],
  work_group_name: [],
  supervisor_name: [],
  supervisor_decision: [],
  sort: DEFAULT_OVERTIME_SORT,
  page: 1,
  per_page: 1,
};
