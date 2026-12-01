/**
 * Pengganti backend LAYANAN MANDIRI selama AUTH_MOCK=true:
 *
 *   GET/POST /leave-types, PUT/DELETE /leave-types/{id}
 *   GET/PUT  /request-settings
 *   GET      /leave-recap?year=
 *   GET      /payslips?period=, /payslips/summary?period=, /payslips/{period}/{employee}; POST /payslips/{period}/notify
 */
import type {
  LeaveRecapRow,
  LeaveTypePayload,
  LeaveTypeResource,
  PayslipPreview,
  PayslipRow,
  PayslipSummary,
  SelfServiceSettings,
} from "@/features/layanan-mandiri/domain/self-service";
import { validateSettings } from "@/features/layanan-mandiri/domain/self-service-rules";

import { recordAuditLog, type AuditActor } from "../audit-log-mock";
import { failure, success, type MockResult } from "../mock-response";
import { createId, getStore } from "../organization-store";
import { getScheduleStore } from "../schedule-store";
import { toEmployeeIdentity } from "../employee-identity-mock";
import { mobileAccountOf } from "./account-mock";

interface SelfServiceStore {
  leaveTypes: LeaveTypeResource[];
  settings: SelfServiceSettings;
}

const globalForMock = globalThis as typeof globalThis & { mockSelfService?: SelfServiceStore };

const SEED_TYPES: LeaveTypeResource[] = [
  { id: "lt-cuti-tahunan", group: "leave", name: "Cuti Tahunan", attendance_code: "C", unit: "workday", attachment_rule: "optional", attachment_over_days: null, is_active: true, requests_count: 4 },
  { id: "lt-sakit", group: "permit", name: "Sakit", attendance_code: "S", unit: "day", attachment_rule: "required_over_days", attachment_over_days: 1, is_active: true, requests_count: 4 },
  { id: "lt-keluarga", group: "permit", name: "Keperluan Keluarga", attendance_code: "I", unit: "day", attachment_rule: "optional", attachment_over_days: null, is_active: true, requests_count: 0 },
  { id: "lt-terlambat", group: "permit", name: "Datang Terlambat", attendance_code: "K", unit: "hour", attachment_rule: "none", attachment_over_days: null, is_active: true, requests_count: 4 },
  { id: "lt-pulang-cepat", group: "permit", name: "Pulang Cepat", attendance_code: "K", unit: "hour", attachment_rule: "none", attachment_over_days: null, is_active: true, requests_count: 0 },
  { id: "lt-keluar-kantor", group: "permit", name: "Keluar Kantor", attendance_code: "K", unit: "hour", attachment_rule: "none", attachment_over_days: null, is_active: true, requests_count: 0 },
  { id: "lt-melahirkan", group: "leave", name: "Cuti Melahirkan", attendance_code: "C", unit: "day", attachment_rule: "required", attachment_over_days: null, is_active: false, requests_count: 0 },
];

const SEED_SETTINGS: SelfServiceSettings = {
  eligible_employment_statuses: ["Karyawan Casual"],
  leave_min_notice_days: 3,
  attachment_max_mb: 2,
  employee_cancel_rule: "while_pending",
  overtime_record_max_days_after: 2,
  overtime_min_start_after_shift_minutes: null,
  supervisor_reminder_days: 2,
  payslip_auto_publish: true,
  payslip_offline_allowed: false,
};

function getSelfService(): SelfServiceStore {
  globalForMock.mockSelfService ??= { leaveTypes: structuredClone(SEED_TYPES), settings: structuredClone(SEED_SETTINGS) };
  return globalForMock.mockSelfService;
}

// --- Jenis Izin & Cuti --------------------------------------------------------------

export function mockListLeaveTypes(): MockResult<LeaveTypeResource[]> {
  return success("Jenis izin & cuti", getSelfService().leaveTypes);
}

function validateLeaveType(payload: LeaveTypePayload, ignoreId: string | null): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  const name = payload.name?.trim() ?? "";
  if (!name) errors.name = ["Nama jenis wajib diisi."];
  else if (getSelfService().leaveTypes.some((item) => item.id !== ignoreId && item.name.toLowerCase() === name.toLowerCase())) {
    errors.name = ["Nama jenis sudah dipakai."];
  }
  if (!["C", "S", "I", "K"].includes(payload.attendance_code)) errors.attendance_code = ["Kode kehadiran tidak valid."];
  if (payload.attachment_rule === "required_over_days" && !(Number(payload.attachment_over_days) >= 1)) {
    errors.attachment_over_days = ["Isi minimal 1 hari."];
  }
  return errors;
}

export function mockCreateLeaveType(payload: LeaveTypePayload, actor: AuditActor): MockResult<LeaveTypeResource | null> {
  const errors = validateLeaveType(payload, null);
  if (Object.keys(errors).length > 0) return failure(422, "Isian jenis belum benar.", errors);
  const type: LeaveTypeResource = { ...payload, name: payload.name.trim(), id: createId("lt"), requests_count: 0 };
  getSelfService().leaveTypes.push(type);
  recordAuditLog(actor, { action: "dibuat", entity_type: "jenis-izin-cuti", entity_id: type.id, entity_label: type.name });
  return success("Jenis izin/cuti ditambahkan", type, 201);
}

export function mockUpdateLeaveType(id: string, payload: LeaveTypePayload, actor: AuditActor): MockResult<LeaveTypeResource | null> {
  const type = getSelfService().leaveTypes.find((item) => item.id === id);
  if (!type) return failure(404, "Jenis tidak ditemukan.");
  const errors = validateLeaveType(payload, id);
  if (Object.keys(errors).length > 0) return failure(422, "Isian jenis belum benar.", errors);
  Object.assign(type, { ...payload, name: payload.name.trim() });
  recordAuditLog(actor, { action: "diubah", entity_type: "jenis-izin-cuti", entity_id: type.id, entity_label: type.name });
  return success("Jenis izin/cuti diperbarui", type);
}

export function mockDeleteLeaveType(id: string, actor: AuditActor): MockResult<null> {
  const store = getSelfService();
  const type = store.leaveTypes.find((item) => item.id === id);
  if (!type) return failure(404, "Jenis tidak ditemukan.");
  if (type.requests_count > 0) return failure(422, "Jenis ini sudah dipakai pengajuan, jadi tidak bisa dihapus. Nonaktifkan saja.");
  store.leaveTypes = store.leaveTypes.filter((item) => item.id !== id);
  recordAuditLog(actor, { action: "dihapus", entity_type: "jenis-izin-cuti", entity_id: id, entity_label: type.name });
  return success("Jenis izin/cuti dihapus", null);
}

// --- Aturan Pengajuan ------------------------------------------------------------------

export function mockGetSettings(): MockResult<SelfServiceSettings> {
  return success("Aturan pengajuan", getSelfService().settings);
}

export function mockUpdateSettings(payload: SelfServiceSettings, actor: AuditActor): MockResult<SelfServiceSettings | null> {
  const errors = validateSettings(payload);
  if (Object.keys(errors).length > 0) {
    return failure(422, "Aturan belum benar.", Object.fromEntries(Object.entries(errors).map(([key, message]) => [key, [String(message)]])));
  }
  getSelfService().settings = { ...payload };
  recordAuditLog(actor, { action: "diubah", entity_type: "aturan-pengajuan", entity_id: null, entity_label: "Aturan Pengajuan" });
  return success("Aturan pengajuan disimpan", getSelfService().settings);
}

// --- Rekap Izin & Cuti -------------------------------------------------------------------

/** Karyawan anggota regu (contoh pengguna aplikasi) dengan akumulasi berpola tetap. */
function groupEmployees() {
  const { employees } = getStore();
  const { workGroups, groupMembers } = getScheduleStore();
  return groupMembers
    .filter((member) => member.end_date === null)
    .map((member) => ({
      employee: employees.find((item) => item.id === member.employee_id),
      group: workGroups.find((item) => item.id === member.group_id),
    }))
    .filter((item) => item.employee !== undefined);
}

export function mockLeaveRecap(year: number): MockResult<LeaveRecapRow[]> {
  const types = getSelfService().leaveTypes;
  const rows = groupEmployees().map(({ employee, group }, index) => {
    const seed = index + year;
    const byType = [
      { leave_type_id: "lt-cuti-tahunan", name: "Cuti Tahunan", days: seed % 6, hours: null },
      { leave_type_id: "lt-sakit", name: "Sakit", days: seed % 3, hours: null },
      { leave_type_id: "lt-terlambat", name: "Datang Terlambat", days: 0, hours: seed % 4 },
    ].filter((item) => item.days > 0 || (item.hours ?? 0) > 0 || types.length === 0);
    return {
      employee: { id: employee!.id, name: employee!.name, employment_status: String(employee!.employment_status), work_group_name: group?.name ?? null },
      totals: {
        leave_days: byType.filter((item) => item.leave_type_id === "lt-cuti-tahunan").reduce((sum, item) => sum + item.days, 0),
        permit_days: byType.filter((item) => item.leave_type_id === "lt-sakit").reduce((sum, item) => sum + item.days, 0),
        permit_hours: byType.reduce((sum, item) => sum + (item.hours ?? 0), 0),
      },
      by_type: byType,
      pending_days: index % 5 === 0 ? 3 : 0,
    };
  });
  return success("Rekap izin & cuti", rows);
}

// --- Slip Upah di Aplikasi -----------------------------------------------------------------

function isPublished(period: string): boolean {
  const now = new Date();
  const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return period < current;
}

function payslipRows(period: string): PayslipRow[] {
  return groupEmployees().map(({ employee, group }, index) => {
    const account = mobileAccountOf(employee!.id);
    const status = !account ? "no_account" : index % 4 === 0 ? "published" : index % 4 === 1 ? "downloaded" : "opened";
    return {
      employee: toEmployeeIdentity(employee!.id, `${period}-28`) ?? {
        id: employee!.id,
        name: employee!.name,
        photo_url: null,
        nik: employee!.nik,
        registration_number: employee!.registration_number,
        employment_status: null,
        position_title: null,
        position_description: null,
        division_name: null,
        sub_unit: null,
        placement_object_name: null,
        work_group_name: group?.name ?? null,
      },
      payroll_group_name: group?.name ?? null,
      published_at: `${period}-28T10:05:00+07:00`,
      downloaded_at: status === "downloaded" ? `${period}-28T19:40:00+07:00` : null,
      net_pay: 4_200_000 + ((index * 137_500) % 1_900_000),
      bank: { name: index % 3 === 0 ? "Mandiri" : "BRI", account_masked: `•••• ${String(1000 + ((index * 733) % 9000))}` },
      status,
      opened_at: status === "opened" || status === "downloaded" ? `${period}-28T19:20:00+07:00` : null,
    };
  });
}

export function mockListPayslips(period: string): MockResult<PayslipRow[]> {
  return success("Slip upah di aplikasi", isPublished(period) ? payslipRows(period) : []);
}

export function mockPayslipSummary(period: string): MockResult<PayslipSummary> {
  if (!isPublished(period)) {
    return success("Ringkasan slip", { locked: false, published: 0, locked_at: null, opened: 0, downloaded: 0, no_account: 0 });
  }
  const rows = payslipRows(period);
  return success("Ringkasan slip", {
    locked: true,
    published: rows.filter((row) => row.status !== "no_account").length,
    locked_at: `${period}-28T10:00:00+07:00`,
    opened: rows.filter((row) => row.status === "opened" || row.status === "downloaded").length,
    downloaded: rows.filter((row) => row.status === "downloaded").length,
    no_account: rows.filter((row) => row.status === "no_account").length,
  });
}

export function mockPayslipPreview(period: string, employeeId: string): MockResult<PayslipPreview | null> {
  const row = payslipRows(period).find((item) => item.employee.id === employeeId);
  if (!row || row.net_pay === null) return failure(404, "Slip tidak ditemukan.");
  const deductions = [
    { label: "BPJS TK & Kesehatan", amount: 170_000 },
    { label: "PPh 21", amount: 58_700 },
    { label: "Lain-lain", amount: 25_000 },
  ];
  const totalDeductions = deductions.reduce((sum, item) => sum + item.amount, 0);
  const gross = row.net_pay + totalDeductions;
  return success("Pratinjau slip", {
    employee: { name: row.employee.name, registration_number: null },
    period_label: period,
    net_pay: row.net_pay,
    bank: row.bank,
    earnings: [
      { label: "Upah harian × 21 HK", amount: gross - 270_200 - 625_000 },
      { label: "Tunjangan lembur (6 jam)", amount: 270_200 },
      { label: "Uang makan (21 hari)", amount: 625_000 },
    ],
    deductions,
  });
}

export function mockNotifyPayslips(period: string, employeeIds: string[] = []): MockResult<{ notified: number } | null> {
  if (!isPublished(period)) return failure(422, "Slip periode ini belum terbit.");
  const rows = payslipRows(period).filter((row) => (employeeIds.length ? employeeIds.includes(row.employee.id) : row.status === "published"));
  return success("Notifikasi dikirim", { notified: rows.filter((row) => row.status !== "no_account").length });
}

export function mockPublishPayslips(period: string): MockResult<null> {
  if (!isPublished(period)) return failure(422, "Daftar Upah periode ini belum dikunci, jadi slip belum bisa diterbitkan.");
  return success("Slip diterbitkan", null);
}
