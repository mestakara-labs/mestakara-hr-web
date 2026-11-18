/**
 * ATURAN & LABEL LAYANAN MANDIRI (tanpa React).
 */
import type { AttachmentRule, LeaveGroup, LeaveTypePayload, LeaveUnit, PayslipStatus, SelfServiceSettings } from "./self-service";

export const LEAVE_GROUP_LABEL: Record<LeaveGroup, string> = { permit: "Izin", leave: "Cuti" };

export const LEAVE_UNIT_LABEL: Record<LeaveUnit, string> = { day: "Hari", workday: "Hari kerja", hour: "Jam" };

export const ATTACHMENT_RULE_LABEL: Record<AttachmentRule, string> = {
  none: "Tanpa lampiran",
  optional: "Opsional",
  required: "Wajib",
  required_over_days: "Wajib jika lebih dari … hari",
};

/** "Wajib surat jika > 1 hari" dsb. untuk kolom tabel. */
export function attachmentText(rule: AttachmentRule, overDays: number | null): string {
  if (rule === "required_over_days") return `Wajib jika lebih dari ${overDays ?? 1} hari`;
  return ATTACHMENT_RULE_LABEL[rule];
}

/** Kode kehadiran yang boleh dipakai jenis izin/cuti (sama dengan kode di Unggah Absensi). */
export const LEAVE_ATTENDANCE_CODES = [
  { value: "C", label: "C — Cuti" },
  { value: "S", label: "S — Sakit" },
  { value: "I", label: "I — Izin" },
  { value: "K", label: "K — Kerja (izin per jam, tetap dihitung hadir)" },
];

export const EMPTY_LEAVE_TYPE: LeaveTypePayload = {
  group: "permit",
  name: "",
  attendance_code: "I",
  unit: "day",
  attachment_rule: "optional",
  attachment_over_days: null,
  is_active: true,
};

export const PAYSLIP_STATUS: Record<PayslipStatus, { label: string; tone: "success" | "info" | "neutral" | "warning" }> = {
  published: { label: "Belum Dibuka", tone: "neutral" },
  opened: { label: "Dibuka", tone: "success" },
  downloaded: { label: "Diunduh", tone: "info" },
  no_account: { label: "Tanpa Akun", tone: "warning" },
};

/** Status kepegawaian yang bisa dipilih di Aturan Pengajuan. */
export const SELF_SERVICE_STATUSES = ["Karyawan Casual", "Karyawan Tetap", "Karyawan PKWT", "Karyawan Daily Worker"];

/** Pemeriksaan angka Aturan Pengajuan di browser. */
export function validateSettings(settings: SelfServiceSettings): Partial<Record<keyof SelfServiceSettings, string>> {
  const errors: Partial<Record<keyof SelfServiceSettings, string>> = {};
  const whole = (value: number, min: number, max: number) => Number.isInteger(value) && value >= min && value <= max;
  if (settings.eligible_employment_statuses.length === 0) errors.eligible_employment_statuses = "Pilih minimal satu status kepegawaian";
  if (!whole(settings.leave_min_notice_days, 0, 60)) errors.leave_min_notice_days = "Isi 0–60 hari";
  if (!whole(settings.attachment_max_mb, 1, 10)) errors.attachment_max_mb = "Isi 1–10 MB";
  if (!whole(settings.overtime_record_max_days_after, 0, 31)) errors.overtime_record_max_days_after = "Isi 0–31 hari";
  if (settings.overtime_min_start_after_shift_minutes !== null && !whole(settings.overtime_min_start_after_shift_minutes, 0, 240)) {
    errors.overtime_min_start_after_shift_minutes = "Isi 0–240 menit, atau kosongkan";
  }
  if (!whole(settings.supervisor_reminder_days, 1, 14)) errors.supervisor_reminder_days = "Isi 1–14 hari";
  return errors;
}
