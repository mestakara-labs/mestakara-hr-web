/**
 * ATURAN TAMPILAN APPROVAL IZIN/CUTI (tanpa React).
 *
 *   requestTypeOption("leave").label   -> "Cuti"
 *   durationLabel({ days: 3 })         -> "3 hari"
 */
import type { RequestStatus, RequestType, SelfServiceRequest, SelfServiceRequestQuery } from "./self-service-request";

export const REQUESTS_PER_PAGE = 10;

/** Urutan bawaan tabel: permohonan terbaru dulu (keputusan pemilik). */
export const DEFAULT_REQUEST_SORT = "-submitted_at";

export const REQUEST_TYPE_OPTIONS: { value: RequestType; label: string; tone: "brand" | "info" | "premium" | "neutral" | "success"; prefix: string }[] = [
  { value: "leave", label: "Cuti", tone: "success", prefix: "CT" },
  { value: "permit", label: "Izin", tone: "info", prefix: "IZ" },
  { value: "field_duty", label: "Dinas Luar", tone: "brand", prefix: "DL" },
  { value: "overtime", label: "Lembur", tone: "premium", prefix: "LB" },
];

/** Jenis yang tampil di Approval Izin/Cuti (lembur punya halaman sendiri). */
export const WEB_REQUEST_TYPES: RequestType[] = ["leave", "permit", "field_duty"];

export function requestTypeOption(type: RequestType) {
  return REQUEST_TYPE_OPTIONS.find((option) => option.value === type) ?? REQUEST_TYPE_OPTIONS[0];
}

export const REQUEST_STATUS_OPTIONS: { value: RequestStatus; label: string; tone: "warning" | "info" | "success" | "danger" | "neutral" }[] = [
  { value: "pending_supervisor", label: "Menunggu Atasan", tone: "warning" },
  { value: "pending_hr", label: "Menunggu Verifikasi", tone: "info" },
  { value: "approved", label: "Disetujui", tone: "success" },
  { value: "rejected", label: "Ditolak", tone: "danger" },
  { value: "cancelled", label: "Dibatalkan", tone: "neutral" },
];

export function requestStatusOption(status: RequestStatus) {
  return REQUEST_STATUS_OPTIONS.find((option) => option.value === status) ?? REQUEST_STATUS_OPTIONS[0];
}

/** Pilihan saringan kolom Keputusan Atasan. */
export const SUPERVISOR_DECISION_OPTIONS = [
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
  { value: "pending", label: "Belum memutuskan" },
];

/** Hanya pengajuan yang sudah disetujui atasan yang bisa diverifikasi / ditolak Superadmin. */
export function canVerify(status: RequestStatus): boolean {
  return status === "pending_hr";
}

/** "disetujui" / "ditolak" / "belum memutuskan" untuk kolom Atasan. */
export function supervisorDecisionText(decision: "approved" | "rejected" | null): string {
  if (decision === "approved") return "disetujui";
  if (decision === "rejected") return "ditolak";
  return "belum memutuskan";
}

/** "3 hari", "2 jam", "-" (durasi dari backend; hari kerja menurut jadwal). */
export function durationLabel(duration: SelfServiceRequest["duration"]): string {
  if (!duration) return "-";
  if (duration.days > 0) return `${duration.days} hari`;
  if (duration.hours) return `${duration.hours} jam`;
  return "-";
}

/** Kode kehadiran yang terisi setelah disetujui: Cuti -> C, Izin -> I (Sakit -> S bila rinciannya sakit). */
export function attendanceCodeOf(request: Pick<SelfServiceRequest, "type" | "summary">): string | null {
  if (request.type === "leave") return "C";
  if (request.type === "permit") return /sakit/i.test(request.summary) ? "S" : "I";
  return null;
}

/**
 * Query untuk badge menu "Approval Izin/Cuti": SEMUA pengajuan Menunggu Verifikasi (tanpa rentang tanggal),
 * cukup 1 baris karena yang dibaca hanya `meta.total`.
 */
export const PENDING_HR_COUNT_QUERY: SelfServiceRequestQuery = {
  date_from: "",
  date_to: "",
  sub_unit_id: "",
  work_group_id: "",
  search: "",
  type: [],
  status: ["pending_hr"],
  position_title: [],
  sub_unit_ids: [],
  placement_object_name: [],
  work_group_name: [],
  supervisor_name: [],
  supervisor_decision: [],
  sort: DEFAULT_REQUEST_SORT,
  page: 1,
  per_page: 1,
};
