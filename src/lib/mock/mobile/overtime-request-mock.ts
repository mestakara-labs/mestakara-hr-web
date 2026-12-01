/**
 * Pengganti backend APPROVAL LEMBUR (route handler src/app/api/overtime-requests/**) selama AUTH_MOCK=true.
 *
 *   GET  /overtime-requests?date_from=&date_to=&sub_unit_id=&work_group_id=&search=&status[]=&...&sort=&page=
 *   GET  /overtime-requests/summary?date_from=&date_to=&sub_unit_id=&work_group_id=
 *   GET  /overtime-requests/{id}
 *   POST /overtime-requests/{id}/calculate   { start, end }
 *   POST /overtime-requests/{id}/approve     { start?, end?, adjustment_reason?, note_for_employee? }
 *   POST /overtime-requests/{id}/reject      { reason_code, reason, note_for_employee? }
 *   POST /overtime-requests/approve-bulk     { ids }
 *   POST /overtime-requests/reject-bulk      { ids, reason_code, reason, note_for_employee? }
 *
 * Angka pengaturan lembur di sini meniru nilai awal Pengaturan Lembur (173, 1,5, 2, bulat 100, kelipatan 30 menit);
 * di backend dibaca dari pengaturan. Casual & Daily Worker: semua jam × 1,5; Tetap & PKWT: jam ke-1 × 1,5, jam ke-2 dst × 2.
 * Biaya selalu tampil (pengguna mock dianggap punya upah.kelola).
 */
import type {
  ApproveBulkResult,
  ApprovePayload,
  CostGroup,
  OvertimeCalculateResult,
  OvertimeCalculation,
  OvertimeDetail,
  OvertimeFilter,
  OvertimePage,
  OvertimeQuery,
  OvertimeRequest,
  OvertimeStatus,
  OvertimeSummary,
  RejectBulkResult,
  RejectOvertimePayload,
} from "@/features/approval-lembur/domain/overtime-request";
import {
  hourlyRate,
  nextHourMultiplier,
  overtimePay,
  type OvertimeCategory,
  type OvertimeRates,
} from "@/features/pengaturan-lembur/domain/overtime-rules";
import { addDays, toDateText } from "@/lib/date";

import { recordAuditLog, type AuditActor } from "../audit-log-mock";
import { toEmployeeIdentity } from "../employee-identity-mock";
import { failure, success, type MockResult } from "../mock-response";
import { getStore } from "../organization-store";
import { getScheduleStore } from "../schedule-store";

const RATES: OvertimeRates = { hourly_divisor: 173, first_hour_multiplier: 1.5, next_hour_multiplier: 2, rounding: 100 };
const TIME_STEP = 30;
const BASE_SALARY = 2_375_000;

interface OvertimeRecord extends OvertimeDetail {
  sub_unit_id: string | null;
  work_group_id: string | null;
}

const globalForMock = globalThis as typeof globalThis & { mockOvertimeRequests?: OvertimeRecord[] };

const TEMPLATES = [
  { start: "14:00", end: "16:00", clockOut: "16:05", reason: "Petik ulang Blok 12 setelah hujan" },
  { start: "14:00", end: "17:00", clockOut: "16:38", reason: "Angkut hasil petik ke gudang" },
  { start: "16:00", end: "19:00", clockOut: "19:04", reason: "Tamu rombongan check-in malam" },
  { start: "17:00", end: "21:00", clockOut: "20:02", reason: "Acara akhir pekan, antrean parkir" },
  { start: "16:00", end: "20:00", clockOut: "20:10", reason: "Perbaikan saluran irigasi" },
  { start: "14:00", end: "15:00", clockOut: "14:02", reason: "Merapikan peralatan" },
];
const STATUSES: OvertimeStatus[] = ["pending_hr", "pending_hr", "approved", "approved", "pending_supervisor", "rejected", "approved", "pending_hr"];

/** "14:00" -> menit sejak tengah malam. */
const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Status karyawan mock ("Karyawan Casual", "Casual Harian", "Karyawan Daily Worker", ...) -> kelompok lembur. */
function categoryOf(employmentStatus: string | null | undefined): OvertimeCategory {
  const status = (employmentStatus ?? "").toLowerCase();
  if (status.includes("daily worker")) return "daily_worker";
  if (status.includes("casual")) return "casual";
  return "permanent_pkwt";
}

function cost(minutes: number, category: OvertimeCategory): number {
  return overtimePay(BASE_SALARY, minutes / 60, RATES, category);
}

function calculation(minutes: number, category: OvertimeCategory): OvertimeCalculation {
  const rate = hourlyRate(BASE_SALARY, RATES);
  const hours = minutes / 60;
  const first = Math.min(hours, 1);
  const next = Math.max(hours - 1, 0);
  // Casual/DW: next_hours.multiplier = first_hour_multiplier (sama seperti respons backend).
  const nextMultiplier = nextHourMultiplier(RATES, category);
  const raw = rate * (first * RATES.first_hour_multiplier + next * nextMultiplier);
  return {
    base_salary: BASE_SALARY,
    hourly_divisor: RATES.hourly_divisor,
    hourly_rate: rate,
    first_hour: { hours: first, multiplier: RATES.first_hour_multiplier, amount: Math.round(rate * first * RATES.first_hour_multiplier) },
    next_hours: { hours: next, multiplier: nextMultiplier, amount: Math.round(rate * next * nextMultiplier) },
    total_before_rounding: Math.round(raw),
    total: cost(minutes, category),
  };
}

function getRecords(): OvertimeRecord[] {
  if (globalForMock.mockOvertimeRequests) return globalForMock.mockOvertimeRequests;
  const { employees } = getStore();
  const { workGroups, groupMembers } = getScheduleStore();
  const today = toDateText(new Date());
  const records: OvertimeRecord[] = [];
  // Contoh "Diganti": lembur disetujui pertama diganti Unggah Lembur (Excel).
  let replacedSample = false;

  groupMembers.slice(0, 24).forEach((member, index) => {
    const group = workGroups.find((item) => item.id === member.group_id);
    const date = addDays(today, -((index * 2) % 20) - 1);
    const employee = toEmployeeIdentity(member.employee_id, date);
    if (!employee) return;
    const category = categoryOf(employee.employment_status);
    const template = TEMPLATES[index % TEMPLATES.length];
    const status = STATUSES[index % STATUSES.length];
    const leader = employees.find((item) => item.id === group?.leader_employee_id);
    const requestedMinutes = toMinutes(template.end) - toMinutes(template.start);
    const adjusted = status === "approved" && template.end > template.clockOut;
    const approvedEnd = adjusted ? toTime(toMinutes(template.start) + Math.floor((toMinutes(template.clockOut) - toMinutes(template.start)) / TIME_STEP) * TIME_STEP) : template.end;
    const approvedMinutes = toMinutes(approvedEnd) - toMinutes(template.start);
    const submittedAt = `${date}T${template.end}:00+07:00`;
    const decidedAt = status === "pending_supervisor" ? null : `${date}T${template.clockOut}:00+07:00`;
    const replaced = status === "approved" && !adjusted && !replacedSample;
    if (replaced) replacedSample = true;

    records.push({
      id: `ot-${index + 1}`,
      number: `LB-${date.slice(0, 7)}-${String(index + 1).padStart(4, "0")}`,
      employee,
      date,
      requested: { start: template.start, end: template.end, duration_minutes: requestedMinutes },
      approved: status === "approved" ? { start: template.start, end: approvedEnd, duration_minutes: approvedMinutes } : null,
      clock_out_at: template.clockOut,
      shift: { code: "P", name: "Pagi", start: "07:00", end: "14:00" },
      hourly_rate: hourlyRate(BASE_SALARY, RATES),
      requested_cost: cost(requestedMinutes, category),
      approved_cost: status === "approved" ? cost(approvedMinutes, category) : status === "rejected" ? 0 : null,
      cost_difference: status === "approved" ? cost(approvedMinutes, category) - cost(requestedMinutes, category) : null,
      reason: template.reason,
      supervisor: {
        name: leader?.name ?? "Atasan Langsung",
        decision: status === "pending_supervisor" ? null : "approved",
        decided_at: decidedAt,
      },
      status,
      is_adjusted: adjusted,
      submitted_at: submittedAt,
      replaced: replaced
        ? { replaced_at: `${addDays(date, 3)}T10:12:00+07:00`, by_source: "import_excel", by: { id: "1", name: "Superadmin" }, by_number: null }
        : null,
      sub_unit_id: employee.sub_unit?.id ?? null,
      work_group_id: group?.id ?? null,
      calculation: { requested: calculation(requestedMinutes, category), approved: status === "approved" ? calculation(approvedMinutes, category) : null },
      timeline: [
        { step: "Diajukan", actor_name: employee.name, at: submittedAt, note: null, state: "done" },
        { step: "Persetujuan atasan", actor_name: leader?.name ?? "Atasan Langsung", at: decidedAt, note: null, state: status === "pending_supervisor" ? "now" : "done" },
        {
          step: "Verifikasi Superadmin",
          actor_name: status === "approved" || status === "rejected" ? "Superadmin" : null,
          at: status === "approved" || status === "rejected" ? `${addDays(date, 1)}T09:00:00+07:00` : null,
          note: null,
          state: status === "pending_hr" ? "now" : status === "approved" ? "done" : status === "rejected" ? "rejected" : "todo",
        },
      ],
      adjustment: adjusted
        ? { reason: "Melebihi jam absen pulang", note_for_employee: null, adjusted_by: { id: "1", name: "Superadmin" }, adjusted_at: `${addDays(date, 1)}T09:00:00+07:00` }
        : null,
      reject: status === "rejected" ? { reason_code: "not_needed", reason: "Pekerjaan bisa diselesaikan besok pagi." } : null,
    });
  });

  globalForMock.mockOvertimeRequests = records;
  return records;
}

function inFilter(record: OvertimeRecord, filter: Partial<OvertimeFilter>, scopeSubUnitId: string | null): boolean {
  if (filter.date_from && record.date < filter.date_from) return false;
  if (filter.date_to && record.date > filter.date_to) return false;
  if (scopeSubUnitId && record.sub_unit_id !== scopeSubUnitId) return false;
  if (filter.sub_unit_id && record.sub_unit_id !== filter.sub_unit_id) return false;
  if (filter.work_group_id && record.work_group_id !== filter.work_group_id) return false;
  return true;
}

const matches = (values: string[] | undefined, value: string | null | undefined) => !values?.length || values.includes(value ?? "");

function toRow(record: OvertimeRecord): OvertimeRequest {
  const { calculation: _c, timeline: _t, adjustment: _a, reject: _r, sub_unit_id: _s, work_group_id: _w, ...row } = record;
  void [_c, _t, _a, _r, _s, _w];
  return row;
}

function sortRows(rows: OvertimeRecord[], sort: string): OvertimeRecord[] {
  const key = sort.replace(/^-/, "") || "submitted_at";
  const direction = !sort || sort.startsWith("-") ? -1 : 1;
  const valueOf = (record: OvertimeRecord): string | number =>
    key === "employee" ? record.employee.name : key === "date" ? record.date : key === "approved_cost" ? (record.approved_cost ?? -1) : (record.submitted_at ?? "");
  return [...rows].sort((a, b) => {
    const left = valueOf(a);
    const right = valueOf(b);
    return (typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right))) * direction;
  });
}

export function mockListOvertime(query: Partial<OvertimeQuery>, scopeSubUnitId: string | null): MockResult<OvertimePage> {
  const search = (query.search ?? "").toLowerCase();
  const filtered = getRecords()
    .filter((record) => inFilter(record, query, scopeSubUnitId))
    .filter(
      (record) =>
        !search ||
        [record.employee.name, record.employee.nik, record.employee.registration_number, record.number].some((text) => text?.toLowerCase().includes(search)),
    )
    // Saringan "replaced" = disetujui lalu diganti; "approved" = disetujui & masih berlaku.
    .filter((record) => matches(query.status, record.status === "approved" && record.replaced ? "replaced" : record.status))
    .filter((record) => matches(query.employment_status, record.employee.employment_status))
    .filter((record) => matches(query.position_title, record.employee.position_title))
    .filter((record) => matches(query.division_name, record.employee.division_name))
    .filter((record) => matches(query.sub_unit_ids, record.sub_unit_id))
    .filter((record) => matches(query.placement_object_name, record.employee.placement_object_name))
    .filter((record) => matches(query.work_group_name, record.employee.work_group_name))
    .filter((record) => matches(query.supervisor_name, record.supervisor?.name))
    .filter((record) => matches(query.supervisor_decision, record.supervisor?.decision ?? "pending"));
  const rows = sortRows(filtered, query.sort ?? "");
  const perPage = Math.min(100, Math.max(1, query.per_page ?? 10));
  const lastPage = Math.max(1, Math.ceil(rows.length / perPage));
  const page = Math.min(Math.max(1, query.page ?? 1), lastPage);
  return success("Daftar pengajuan lembur.", {
    items: rows.slice((page - 1) * perPage, page * perPage).map(toRow),
    meta: { current_page: page, per_page: perPage, total: rows.length, last_page: lastPage },
  });
}

function groupBy(rows: OvertimeRecord[], key: (record: OvertimeRecord) => { id?: string | null; name: string | null }): CostGroup[] {
  const groups = new Map<string, CostGroup>();
  for (const record of rows) {
    const { id, name } = key(record);
    const mapKey = `${id ?? ""}|${name ?? ""}`;
    const group = groups.get(mapKey) ?? { id: id ?? null, name, minutes: 0, cost: 0, count: 0 };
    group.minutes += record.approved?.duration_minutes ?? 0;
    group.cost = (group.cost ?? 0) + (record.approved_cost ?? 0);
    group.count++;
    groups.set(mapKey, group);
  }
  return [...groups.values()].sort((a, b) => (b.cost ?? 0) - (a.cost ?? 0));
}

export function mockOvertimeSummary(filter: Partial<OvertimeFilter>, scopeSubUnitId: string | null): MockResult<OvertimeSummary> {
  const rows = getRecords().filter((record) => inFilter(record, filter, scopeSubUnitId));
  const byStatus = Object.fromEntries(
    (["pending_supervisor", "pending_hr", "approved", "rejected"] as OvertimeStatus[]).map((status) => {
      const items = rows.filter((record) => record.status === status);
      const minutes = items.reduce((sum, record) => sum + (record.approved?.duration_minutes ?? record.requested.duration_minutes), 0);
      // Lembur disetujui yang sudah diganti data lebih baru tidak dihitung di biaya.
      const estimated = status === "rejected" ? 0 : items.filter((record) => !record.replaced).reduce((sum, record) => sum + (record.approved_cost ?? record.requested_cost ?? 0), 0);
      return [status, { count: items.length, minutes, estimated_cost: estimated }];
    }),
  ) as OvertimeSummary["by_status"];
  const approved = rows.filter((record) => record.status === "approved" && !record.replaced);
  const adjusted = approved.filter((record) => record.is_adjusted);
  const objects = groupBy(approved, (record) => ({ id: null, name: record.employee.placement_object_name }));
  return success("Ringkasan pengajuan lembur.", {
    by_status: byStatus,
    approved_cost_by: {
      sub_unit: groupBy(approved, (record) => ({ id: record.employee.sub_unit?.id ?? null, name: record.employee.sub_unit?.name ?? null })),
      employment_status: groupBy(approved, (record) => ({ name: record.employee.employment_status })),
      division: groupBy(approved, (record) => ({ id: null, name: record.employee.division_name })),
      placement_object: {
        top: objects.slice(0, 5),
        others_count: Math.max(0, objects.length - 5),
        others_cost: objects.slice(5).reduce((sum, item) => sum + (item.cost ?? 0), 0),
      },
    },
    adjusted: {
      count: adjusted.length,
      minutes_diff: adjusted.reduce((sum, record) => sum + (record.approved!.duration_minutes - record.requested.duration_minutes), 0),
      cost_diff: adjusted.reduce((sum, record) => sum + (record.cost_difference ?? 0), 0),
    },
  });
}

export function mockGetOvertime(id: string): MockResult<OvertimeDetail | null> {
  const record = getRecords().find((item) => item.id === id);
  return record ? success("Detail pengajuan lembur.", record) : failure(404, "Pengajuan lembur tidak ditemukan.");
}

/** Durasi disetujui (dibulatkan ke bawah per kelipatan) atau pesan 422. */
function checkedMinutes(record: OvertimeRecord, start: string, end: string): number | string {
  if (end <= start) return "Jam selesai harus setelah jam mulai";
  if (record.clock_out_at && end > record.clock_out_at) return `Jam selesai tidak boleh melewati absen pulang (${record.clock_out_at.replace(":", ".")})`;
  return Math.floor((toMinutes(end) - toMinutes(start)) / TIME_STEP) * TIME_STEP;
}

export function mockCalculateOvertime(id: string, start: string, end: string): MockResult<OvertimeCalculateResult | null> {
  const record = getRecords().find((item) => item.id === id);
  if (!record) return failure(404, "Pengajuan lembur tidak ditemukan.");
  const minutes = checkedMinutes(record, start, end);
  if (typeof minutes === "string") return failure(422, minutes, { end: [minutes] });
  const category = categoryOf(record.employee.employment_status);
  return success("Perhitungan lembur.", {
    duration_minutes: minutes,
    calculation: calculation(minutes, category),
    cost: cost(minutes, category),
    cost_difference: cost(minutes, category) - (record.requested_cost ?? 0),
  });
}

export function mockApproveOvertime(id: string, payload: ApprovePayload, actor: AuditActor): MockResult<OvertimeDetail | null> {
  const record = getRecords().find((item) => item.id === id);
  if (!record) return failure(404, "Pengajuan lembur tidak ditemukan.");
  if (record.status !== "pending_hr") return failure(422, "Hanya lembur yang menunggu verifikasi yang bisa disetujui.");
  const start = payload.start ?? record.requested.start;
  const end = payload.end ?? record.requested.end;
  const adjusted = start !== record.requested.start || end !== record.requested.end;
  if (adjusted && !payload.adjustment_reason?.trim()) {
    return failure(422, "Alasan penyesuaian wajib diisi", { adjustment_reason: ["Alasan penyesuaian wajib diisi"] });
  }
  const minutes = adjusted ? checkedMinutes(record, start, end) : record.requested.duration_minutes;
  if (typeof minutes === "string") return failure(422, minutes, { end: [minutes] });
  const approvedEnd = toTime(toMinutes(start) + minutes);
  const category = categoryOf(record.employee.employment_status);
  const now = new Date().toISOString();
  record.status = "approved";
  record.approved = { start, end: approvedEnd, duration_minutes: minutes };
  record.approved_cost = cost(minutes, category);
  record.cost_difference = record.approved_cost - (record.requested_cost ?? 0);
  record.is_adjusted = adjusted;
  record.calculation = { ...record.calculation, approved: calculation(minutes, category) };
  record.adjustment = adjusted
    ? { reason: payload.adjustment_reason ?? null, note_for_employee: payload.note_for_employee ?? null, adjusted_by: { id: actor.id ?? "", name: actor.name }, adjusted_at: now }
    : null;
  record.timeline = record.timeline.map((step, index) => (index === 2 ? { ...step, actor_name: actor.name, at: now, state: "done" } : step));
  recordAuditLog(actor, { action: "diubah", entity_type: "lembur", entity_id: record.id, entity_label: `${record.number} ${adjusted ? "disesuaikan" : "disetujui"}` });
  return success("Lembur disetujui.", record);
}

export function mockRejectOvertime(id: string, payload: RejectOvertimePayload, actor: AuditActor): MockResult<OvertimeDetail | null> {
  const record = getRecords().find((item) => item.id === id);
  if (!record) return failure(404, "Pengajuan lembur tidak ditemukan.");
  if (record.status !== "pending_hr") return failure(422, "Hanya lembur yang menunggu verifikasi yang bisa ditolak.");
  if (!payload.reason?.trim()) return failure(422, "Alasan penolakan wajib diisi", { reason: ["Alasan penolakan wajib diisi"] });
  record.status = "rejected";
  record.approved_cost = 0;
  record.reject = { reason_code: payload.reason_code, reason: payload.reason };
  record.timeline = record.timeline.map((step, index) => (index === 2 ? { ...step, actor_name: actor.name, at: new Date().toISOString(), note: payload.reason, state: "rejected" } : step));
  recordAuditLog(actor, { action: "diubah", entity_type: "lembur", entity_id: record.id, entity_label: `${record.number} ditolak` });
  return success("Lembur ditolak.", record);
}

export function mockApproveOvertimeBulk(ids: string[], actor: AuditActor): MockResult<ApproveBulkResult> {
  const result: ApproveBulkResult = { approved: [], failed: [], totals: { count: 0, minutes: 0, cost: 0 } };
  for (const id of ids ?? []) {
    const response = mockApproveOvertime(id, {}, actor);
    const record = response.body.data;
    if (response.status === 200 && record) {
      result.approved.push({ id, cost: record.approved_cost });
      result.totals.count++;
      result.totals.minutes += record.approved?.duration_minutes ?? 0;
      result.totals.cost = (result.totals.cost ?? 0) + (record.approved_cost ?? 0);
    } else {
      result.failed.push({ id, message: response.body.message });
    }
  }
  return success(`${result.totals.count} lembur disetujui.`, result);
}

export function mockRejectOvertimeBulk(ids: string[], payload: RejectOvertimePayload, actor: AuditActor): MockResult<RejectBulkResult> {
  const result: RejectBulkResult = { rejected: [], failed: [] };
  for (const id of ids ?? []) {
    const response = mockRejectOvertime(id, payload, actor);
    if (response.status === 200) result.rejected.push({ id });
    else result.failed.push({ id, message: response.body.message });
  }
  return success(`${result.rejected.length} lembur ditolak.`, result);
}

/** Baca query API (`key[]` atau `key=a,b`) untuk route handler mode mock. */
export function overtimeQueryFromParams(params: URLSearchParams): OvertimeQuery {
  const text = (key: string) => params.get(key) ?? "";
  const list = (key: string) => [...params.getAll(`${key}[]`), ...(text(key) ? text(key).split(",") : [])];
  return {
    date_from: text("date_from"),
    date_to: text("date_to"),
    sub_unit_id: text("sub_unit_id"),
    work_group_id: text("work_group_id"),
    search: text("search"),
    status: list("status"),
    employment_status: list("employment_status"),
    position_title: list("position_title"),
    division_name: list("division_name"),
    sub_unit_ids: list("sub_unit_ids"),
    placement_object_name: list("placement_object_name"),
    work_group_name: list("work_group_name"),
    supervisor_name: list("supervisor_name"),
    supervisor_decision: list("supervisor_decision"),
    sort: text("sort"),
    page: Number(text("page")) || 1,
    per_page: Number(text("per_page")) || 10,
  };
}

/** Semua lembur mock beserta subunit/regu (dipakai mock Rekap Lembur supaya angkanya sama dengan Approval Lembur). */
export function mockOvertimeRecords(): (OvertimeDetail & { sub_unit_id: string | null; work_group_id: string | null })[] {
  return getRecords();
}
