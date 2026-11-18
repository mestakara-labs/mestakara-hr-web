/**
 * ATURAN TAMPILAN PENGAJUAN (tanpa React).
 */
import type { RequestStatus, RequestType } from "./self-service-request";

export const REQUESTS_PER_PAGE = 20;

export const REQUEST_TYPE_OPTIONS: { value: RequestType; label: string; tone: "brand" | "info" | "premium" | "neutral"; prefix: string }[] = [
  { value: "permit", label: "Izin", tone: "info", prefix: "IZ" },
  { value: "leave", label: "Cuti", tone: "brand", prefix: "CT" },
  { value: "overtime", label: "Lembur", tone: "premium", prefix: "LB" },
  { value: "field_duty", label: "Dinas Luar", tone: "neutral", prefix: "DL" },
];

export function requestTypeOption(type: RequestType) {
  return REQUEST_TYPE_OPTIONS.find((option) => option.value === type) ?? REQUEST_TYPE_OPTIONS[0];
}

export const REQUEST_STATUS_OPTIONS: { value: RequestStatus; label: string; tone: "warning" | "info" | "success" | "danger" | "neutral" }[] = [
  { value: "pending_hr", label: "Menunggu Verifikasi SDM", tone: "info" },
  { value: "pending_supervisor", label: "Menunggu Atasan", tone: "warning" },
  { value: "approved", label: "Disetujui", tone: "success" },
  { value: "rejected", label: "Ditolak", tone: "danger" },
  { value: "cancelled", label: "Dibatalkan", tone: "neutral" },
];

export function requestStatusOption(status: RequestStatus) {
  return REQUEST_STATUS_OPTIONS.find((option) => option.value === status) ?? REQUEST_STATUS_OPTIONS[0];
}

/** Hanya pengajuan yang sudah disetujui atasan yang bisa diverifikasi / ditolak Admin SDM. */
export function canVerify(status: RequestStatus): boolean {
  return status === "pending_hr";
}

/** "Disetujui 4 Nov 09.20" dsb. untuk kolom Atasan. */
export function supervisorDecisionText(decision: "approved" | "rejected" | null): string {
  if (decision === "approved") return "disetujui";
  if (decision === "rejected") return "ditolak";
  return "belum memutuskan";
}
