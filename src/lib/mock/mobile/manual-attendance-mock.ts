/**
 * Pengganti backend ABSEN MANUAL (route handler src/app/api/manual-attendances/**) selama AUTH_MOCK=true.
 *
 *   GET  /manual-attendances/context?employee_id=&date=
 *   GET  /manual-attendances/group-preview?work_group_id=&date=
 *   POST /manual-attendances                 (multipart; per karyawan / per regu)
 *   GET  /manual-attendances/{id}
 *   POST /manual-attendances/{id}/cancel     { reason }
 *
 * Absen manual disimpan di globalThis dan ikut tampil di Rekap Daftar Hadir (attendance-record-mock.ts: activeManualFor).
 */
import type {
  ClockType,
  GroupPreview,
  LocationMode,
  ManualAttendanceContext,
  ManualAttendanceDetail,
  ManualAttendanceResult,
} from "@/features/rekap-hadir/domain/manual-attendance";
import { reasonError } from "@/features/rekap-hadir/domain/manual-attendance-rules";

import { recordAuditLog, type AuditActor } from "../audit-log-mock";
import { toEmployeeIdentity, workGroupOf } from "../employee-identity-mock";
import { failure, success, type MockResult } from "../mock-response";
import { createId } from "../organization-store";
import { getScheduleStore, todayText } from "../schedule-store";
import { getLocationStore } from "./location-store";

/** Shift contoh (sama dengan attendance-record-mock). */
const SHIFT = { code: "P", name: "Pagi", start: "07:00", end: "14:00" };

export interface ManualRecord {
  id: string;
  employee_id: string;
  date: string;
  clock_type: ClockType;
  clock_in: string | null;
  clock_out: string | null;
  location_mode: LocationMode;
  location_name: string | null;
  reason: string;
  note: string | null;
  attachment_name: string | null;
  attachment_size: number;
  created_by: { id: string; name: string };
  created_at: string;
  cancelled_at: string | null;
  cancelled_by: { id: string; name: string } | null;
  cancel_reason: string | null;
}

const globalForMock = globalThis as typeof globalThis & { mockManualAttendances?: ManualRecord[] };

function records(): ManualRecord[] {
  globalForMock.mockManualAttendances ??= [];
  return globalForMock.mockManualAttendances;
}

/** Absen manual yang masih berlaku untuk karyawan pada tanggal itu (dipakai Rekap Daftar Hadir mock). */
export function activeManualFor(employeeId: string, date: string): ManualRecord | null {
  return records().find((item) => item.employee_id === employeeId && item.date === date && !item.cancelled_at) ?? null;
}

function locationsOfEmployee(employeeId: string, date: string) {
  const group = workGroupOf(employeeId, date);
  const { locations, links } = getLocationStore();
  return locations
    .filter((location) => location.is_active && links.some((link) => link.group_id === group?.id && link.location_id === location.id))
    .map((location) => ({ id: location.id, name: location.name }));
}

export function mockManualContext(employeeId: string, date: string): MockResult<ManualAttendanceContext | null> {
  const employee = toEmployeeIdentity(employeeId, date);
  if (!employee) return failure(404, "Karyawan tidak ditemukan.");
  const existing = activeManualFor(employeeId, date);
  return success("Konteks absen manual", {
    employee: { ...employee, supervisor_name: null },
    shift: SHIFT,
    work_group_locations: locationsOfEmployee(employeeId, date),
    existing: existing ? { clock_in: existing.clock_in, clock_out: existing.clock_out, source: "manual" } : null,
    blocked_reason: existing?.clock_in && existing.clock_out ? "already_complete" : null,
  });
}

export function mockGroupPreview(groupId: string, date: string): MockResult<GroupPreview | null> {
  const { workGroups, groupMembers } = getScheduleStore();
  const group = workGroups.find((item) => item.id === groupId);
  if (!group) return failure(404, "Regu kerja tidak ditemukan.");
  const { locations, links } = getLocationStore();

  const members = groupMembers
    .filter((member) => member.group_id === groupId && member.start_date <= date && (member.end_date === null || member.end_date >= date))
    .map((member, index) => {
      const employee = toEmployeeIdentity(member.employee_id, date);
      const manual = activeManualFor(member.employee_id, date);
      // Contoh: setiap anggota ke-5 sedang cuti.
      const onLeave = index % 5 === 4;
      const complete = Boolean(manual?.clock_in && manual.clock_out);
      return employee
        ? {
            employee,
            current_status: onLeave ? ("on_leave" as const) : complete ? ("complete" as const) : manual?.clock_in ? ("clock_in_only" as const) : ("not_clocked" as const),
            existing: manual ? { clock_in: manual.clock_in, clock_out: manual.clock_out } : null,
            selectable: !onLeave && !complete,
            skip_reason: onLeave ? ("on_leave" as const) : complete ? ("already_complete" as const) : null,
          }
        : null;
    })
    .filter((member) => member !== null);

  return success("Pratinjau absen regu", {
    shift: SHIFT,
    locations: locations
      .filter((location) => location.is_active && links.some((link) => link.group_id === groupId && link.location_id === location.id))
      .map((location) => ({ id: location.id, name: location.name })),
    members,
  });
}

/** Simpan dari FormData (bentuk sama dengan yang dikirim ke Laravel). */
export function mockCreateManual(form: FormData, actor: AuditActor): MockResult<ManualAttendanceResult | null> {
  const text = (key: string) => String(form.get(key) ?? "").trim();
  const date = text("date");
  const reason = text("reason");
  const errors: Record<string, string[]> = {};
  if (!date) errors.date = ["Tanggal wajib diisi"];
  else if (date > todayText()) errors.date = ["Tanggal tidak boleh di masa depan"];
  const reasonMessage = reasonError(reason);
  if (reasonMessage) errors.reason = [reasonMessage];

  const mode = text("mode");
  const entries: { employee_id: string; clock_type: ClockType; clock_in: string | null; clock_out: string | null }[] = [];
  if (mode === "employee") {
    const type = (text("clock_type") || "in_out") as ClockType;
    if (type !== "out_only" && !text("clock_in")) errors.clock_in = ["Jam masuk wajib diisi"];
    if (type !== "in_only" && !text("clock_out")) errors.clock_out = ["Jam pulang wajib diisi"];
    if (text("location_mode") === "field_duty" ? !text("field_duty_place") : !text("location_id")) {
      errors[text("location_mode") === "field_duty" ? "field_duty_place" : "location_id"] = ["Lokasi absen wajib diisi"];
    }
    entries.push({
      employee_id: text("employee_id"),
      clock_type: type,
      clock_in: type === "out_only" ? null : text("clock_in"),
      clock_out: type === "in_only" ? null : text("clock_out"),
    });
  } else {
    for (let index = 0; form.has(`entries[${index}][employee_id]`); index++) {
      const clockIn = text(`entries[${index}][clock_in]`) || null;
      const clockOut = text(`entries[${index}][clock_out]`) || null;
      entries.push({
        employee_id: text(`entries[${index}][employee_id]`),
        clock_type: clockIn && clockOut ? "in_out" : clockIn ? "in_only" : "out_only",
        clock_in: clockIn,
        clock_out: clockOut,
      });
    }
  }
  if (Object.keys(errors).length > 0) return failure(422, "Isian absen manual belum benar.", errors);

  const locationName =
    text("location_mode") === "field_duty"
      ? text("field_duty_place")
      : (getLocationStore().locations.find((location) => location.id === text("location_id"))?.name ?? null);
  const attachment = form.get("attachment");
  const result: ManualAttendanceResult = { created: [], skipped: [], failed: [] };

  for (const entry of entries) {
    const existing = activeManualFor(entry.employee_id, date);
    if (existing?.clock_in && existing.clock_out) {
      result.skipped.push({ employee_id: entry.employee_id, reason: "already_complete" });
      continue;
    }
    if (!entry.clock_in && !entry.clock_out) {
      result.failed.push({ employee_id: entry.employee_id, message: "Jam masuk atau jam pulang wajib diisi" });
      continue;
    }
    const record: ManualRecord = {
      id: createId("manual"),
      employee_id: entry.employee_id,
      date,
      clock_type: entry.clock_type,
      clock_in: entry.clock_in,
      clock_out: entry.clock_out,
      location_mode: text("location_mode") === "field_duty" ? "field_duty" : "work_location",
      location_name: locationName,
      reason,
      note: text("note") || null,
      attachment_name: attachment instanceof File ? attachment.name : null,
      attachment_size: attachment instanceof File ? attachment.size : 0,
      created_by: { id: String(actor.id), name: actor.name },
      created_at: new Date().toISOString(),
      cancelled_at: null,
      cancelled_by: null,
      cancel_reason: null,
    };
    records().push(record);
    result.created.push({ id: record.id, employee_id: record.employee_id, date });
    recordAuditLog(actor, { action: "dibuat", entity_type: "absen-manual", entity_id: record.id, entity_label: `${toEmployeeIdentity(record.employee_id)?.name ?? "-"} · ${date}` });
  }

  return success(`${result.created.length} absen manual disimpan.`, result, result.created.length > 0 ? 201 : 200);
}

export function mockGetManual(id: string): MockResult<ManualAttendanceDetail | null> {
  const record = records().find((item) => item.id === id);
  if (!record) return failure(404, "Absen manual tidak ditemukan.");
  const employee = toEmployeeIdentity(record.employee_id, record.date);
  if (!employee) return failure(404, "Karyawan tidak ditemukan.");
  return success("Detail absen manual", {
    id: record.id,
    employee,
    date: record.date,
    shift: SHIFT,
    clock_in: record.clock_in,
    clock_out: record.clock_out,
    clock_type: record.clock_type,
    location_mode: record.location_mode,
    location_name: record.location_name,
    reason: record.reason,
    note: record.note,
    // Mock tidak menyimpan isi file; hanya nama & ukurannya.
    attachment: record.attachment_name ? { name: record.attachment_name, size: record.attachment_size, url: `/api/manual-attendances/${record.id}/attachment` } : null,
    created_by: record.created_by,
    created_at: record.created_at,
    cancelled_at: record.cancelled_at,
    cancelled_by: record.cancelled_by,
    cancel_reason: record.cancel_reason,
  });
}

export function mockCancelManual(id: string, reason: string, actor: AuditActor): MockResult<null> {
  const record = records().find((item) => item.id === id);
  if (!record) return failure(404, "Absen manual tidak ditemukan.");
  if (record.cancelled_at) return failure(422, "Absen manual ini sudah dibatalkan.");
  const message = reasonError(reason ?? "");
  if (message) return failure(422, message, { reason: [message.replace("Alasan", "Alasan pembatalan")] });
  Object.assign(record, { cancelled_at: new Date().toISOString(), cancelled_by: { id: String(actor.id), name: actor.name }, cancel_reason: reason.trim() });
  recordAuditLog(actor, { action: "dibatalkan", entity_type: "absen-manual", entity_id: record.id, entity_label: record.date });
  return success("Absen manual dibatalkan", null);
}
