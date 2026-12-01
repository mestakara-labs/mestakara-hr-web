/**
 * Pengganti backend VERIFIKASI PENGAJUAN (route handler src/app/api/leave-requests/**) selama AUTH_MOCK=true.
 *
 *   GET  /leave-requests?date_from=&date_to=&sub_unit_id=&work_group_id=&search=&type[]=&status[]=&...&sort=&page=
 *   GET  /leave-requests/summary?date_from=&date_to=&sub_unit_id=&work_group_id=   (+ flow)
 *   GET  /leave-requests/{id}
 *   POST /leave-requests/{id}/verify    { note }
 *   POST /leave-requests/{id}/reject    { reason_code, reason, note_for_employee }
 *   POST /leave-requests/verify-bulk    { ids, note } -> { approved: [{ id }], failed: [{ id, message }] }
 *
 * Lembur tidak tampil di daftar web (Approval Lembur punya halaman sendiri), tetapi tetap ada di data untuk detail lama.
 */
import type {
  RejectPayload,
  RequestStatus,
  RequestType,
  SelfServiceRequest,
  SelfServiceRequestDetail,
  SelfServiceRequestFilter,
  SelfServiceRequestPage,
  SelfServiceRequestQuery,
  SelfServiceRequestSummary,
  VerifyBulkResult,
} from "@/features/pengajuan/domain/self-service-request";
import { addDays, toDateText } from "@/lib/date";

import { recordAuditLog, type AuditActor } from "../audit-log-mock";
import { toEmployeeIdentity as mockEmployeeIdentity } from "../employee-identity-mock";
import { failure, success, type MockResult } from "../mock-response";
import { getStore, toEmployeeProfileResource } from "../organization-store";
import { getScheduleStore } from "../schedule-store";

interface RequestRecord extends SelfServiceRequestDetail {
  sub_unit_id: string | null;
  work_group_id: string | null;
}

const globalForMock = globalThis as typeof globalThis & { mockSelfServiceRequests?: RequestRecord[] };

const TEMPLATES: { type: RequestType; summary: string; days: number; time: [string, string] | null; attachment: string | null }[] = [
  { type: "leave", summary: "Cuti Tahunan · 3 hari", days: 3, time: null, attachment: "1 berkas" },
  { type: "permit", summary: "Sakit · 2 hari", days: 2, time: null, attachment: "Surat dokter" },
  { type: "overtime", summary: "Reguler · 3 jam", days: 1, time: ["16.00", "19.00"], attachment: null },
  { type: "field_duty", summary: "Dinas Prov. Jabar, Bandung", days: 1, time: ["07.30", "15.00"], attachment: "Surat tugas" },
  { type: "permit", summary: "Datang Terlambat · 2 jam", days: 1, time: ["07.00", "09.00"], attachment: null },
  { type: "leave", summary: "Cuti Tahunan · 1 hari", days: 1, time: null, attachment: null },
];
const STATUSES: RequestStatus[] = ["pending_hr", "pending_hr", "pending_supervisor", "approved", "pending_hr", "rejected", "approved", "cancelled"];
const PREFIX: Record<RequestType, string> = { permit: "IZ", leave: "CT", overtime: "LB", field_duty: "DL" };

function getRequests(): RequestRecord[] {
  if (globalForMock.mockSelfServiceRequests) return globalForMock.mockSelfServiceRequests;
  const { employees } = getStore();
  const { workGroups, groupMembers } = getScheduleStore();
  const today = toDateText(new Date());
  const records: RequestRecord[] = [];

  groupMembers.slice(0, 40).forEach((member, index) => {
    const employee = employees.find((item) => item.id === member.employee_id);
    const group = workGroups.find((item) => item.id === member.group_id);
    if (!employee) return;
    const template = TEMPLATES[index % TEMPLATES.length];
    const status = STATUSES[index % STATUSES.length];
    const start = addDays(today, (index % 9) - 3);
    const end = addDays(start, template.days - 1);
    const leader = employees.find((item) => item.id === group?.leader_employee_id);
    const supervisorName = leader?.name ?? "Atasan Langsung";
    const submittedAt = `${addDays(start, -5)}T19:12:00+07:00`;
    const decidedAt = status === "pending_supervisor" ? null : `${addDays(start, -3)}T09:20:00+07:00`;
    const profile = toEmployeeProfileResource(employee);

    records.push({
      id: `req-${index + 1}`,
      number: `${PREFIX[template.type]}-${start.slice(0, 7)}-${String(index + 1).padStart(4, "0")}`,
      type: template.type,
      employee: mockEmployeeIdentity(employee.id, start) ?? {
        id: employee.id,
        name: employee.name,
        photo_url: null,
        nik: employee.nik,
        registration_number: employee.registration_number,
        employment_status: null,
        position_title: profile.position?.title ?? null,
        position_description: profile.position?.description ?? null,
        division_name: null,
        sub_unit: null,
        placement_object_name: null,
        work_group_name: group?.name ?? null,
      },
      summary: template.summary,
      date_range: { start, end },
      time_range: template.time ? { start: template.time[0], end: template.time[1] } : null,
      supervisor: {
        name: supervisorName,
        decision: status === "pending_supervisor" ? null : status === "rejected" && index % 2 === 1 ? "rejected" : "approved",
        decided_at: decidedAt,
      },
      attachments_count: template.attachment ? 1 : 0,
      attachment_label: template.attachment,
      status,
      sub_unit_id: group?.sub_unit_id ?? null,
      work_group_id: group?.id ?? null,
      submitted_at: submittedAt,
      duration: template.time && template.type === "permit" ? { days: 0, hours: 2 } : { days: template.days, hours: null },
      employee_detail: {
        nik: employee.nik,
        employment_status: String(employee.employment_status),
        sub_unit_name: profile.position?.sub_unit.name ?? null,
      },
      details: detailsOf(template.type, start, end, template.time),
      description:
        template.type === "leave"
          ? "Menghadiri pernikahan saudara di Yogyakarta."
          : template.type === "permit"
            ? "Demam sejak semalam, sudah periksa ke puskesmas."
            : template.type === "overtime"
              ? "Menyiapkan 6 unit glamping untuk rombongan tamu yang datang malam."
              : "Mendampingi rombongan tamu wisata petik teh dari Dinas Pariwisata.",
      attachments: template.attachment ? [{ name: `${template.attachment.toLowerCase().replaceAll(" ", "-")}.pdf`, size: "184 KB", url: `/api/leave-requests/req-${index + 1}/attachments/file-1` }] : [],
      timeline: [
        { step: "Diajukan karyawan", actor_name: "aplikasi mobile", at: submittedAt, note: null, state: "done" },
        {
          step: "Disetujui atasan",
          actor_name: supervisorName,
          at: decidedAt,
          note: status === "pending_supervisor" ? null : "Sudah ada pengganti.",
          state: status === "pending_supervisor" ? "now" : status === "rejected" && index % 2 === 1 ? "rejected" : "done",
        },
        {
          step: "Verifikasi Superadmin",
          actor_name: status === "approved" || (status === "rejected" && index % 2 === 0) ? "Superadmin" : null,
          at: status === "approved" ? `${addDays(start, -2)}T10:00:00+07:00` : null,
          note: null,
          state: status === "pending_hr" ? "now" : status === "approved" ? "done" : status === "rejected" && index % 2 === 0 ? "rejected" : "todo",
        },
        { step: template.type === "overtime" ? "Masuk Lembur Reguler" : "Kehadiran terisi", actor_name: null, at: null, note: null, state: status === "approved" ? "done" : "todo" },
      ],
      checks:
        template.type === "leave"
          ? [{ ok: true, message: "Diajukan H-5 (batas minimal H-3)." }]
          : template.type === "overtime"
            ? [{ ok: true, message: "Jam mulai lembur sesuai Pengaturan Lembur. Dicatat H+0, dalam batas pencatatan H+2." }]
            : [],
      team_availability:
        template.type === "leave" || template.type === "permit"
          ? Array.from({ length: template.days }, (_, offset) => {
              const present = 5 - offset;
              return {
                date: addDays(start, offset),
                present,
                absent_names: [employee.name, ...(offset > 0 ? ["Lina Marlina"] : [])],
                total: 6,
                tone: present >= 5 ? ("success" as const) : present >= 4 ? ("warning" as const) : ("danger" as const),
              };
            })
          : null,
      overtime_recap: template.type === "overtime" ? { month_label: start.slice(0, 7), total_hours: 9, count: 3, week_hours: 3, estimated_pay: 270200 } : null,
      field_duty_location: template.type === "field_duty" ? { latitude: -6.9024, longitude: 107.6186, accuracy_m: 12, address: "Jl. Diponegoro No. 22, Bandung" } : null,
    });
  });

  globalForMock.mockSelfServiceRequests = records;
  return records;
}

function detailsOf(type: RequestType, start: string, end: string, time: [string, string] | null) {
  if (type === "overtime") {
    return [
      { label: "Tanggal", value: start },
      { label: "Jam", value: time ? `${time[0]} – ${time[1]}` : "-" },
      { label: "Durasi", value: "3 jam" },
      { label: "Jenis", value: "Reguler" },
      { label: "Shift hari itu", value: "Tengah 10.00–14.00" },
    ];
  }
  if (type === "field_duty") {
    return [
      { label: "Tujuan / lokasi kegiatan", value: "Dinas Pariwisata Prov. Jawa Barat, Bandung" },
      { label: "Absen masuk", value: `${start} ${time?.[0] ?? ""} · online` },
      { label: "Estimasi selesai", value: "15.00 WIB" },
      { label: "Pihak ditemui", value: "Bidang Destinasi Wisata" },
      { label: "No. surat tugas", value: "ST/AGW/112/XI/2026" },
    ];
  }
  return [
    { label: "Jenis", value: type === "leave" ? "Cuti Tahunan" : "Sakit" },
    { label: "Tanggal", value: start === end ? start : `${start} s.d. ${end}` },
    { label: "Durasi", value: "dihitung dari jadwal" },
    { label: "Kode kehadiran", value: type === "leave" ? "C (Cuti)" : "S (Sakit)" },
    { label: "Pengganti", value: type === "leave" ? "Rina Marlina" : "-" },
  ];
}

function toRow(record: RequestRecord): SelfServiceRequest {
  const { id, number, type, employee, summary, date_range, time_range, supervisor, attachments_count, attachment_label, status, submitted_at, duration } =
    record;
  return { id, number, type, employee, summary, date_range, time_range, supervisor, attachments_count, attachment_label, status, submitted_at, duration };
}

/** Pengajuan web (tanpa lembur) yang tanggalnya beririsan dengan rentang + subunit/regu halaman + cakupan Admin Sub Unit. */
function inFilter(record: RequestRecord, filter: Partial<SelfServiceRequestFilter>, scopeSubUnitId: string | null): boolean {
  if (record.type === "overtime") return false;
  if (filter.date_from && record.date_range.end < filter.date_from) return false;
  if (filter.date_to && record.date_range.start > filter.date_to) return false;
  if (scopeSubUnitId && record.sub_unit_id !== scopeSubUnitId) return false;
  if (filter.sub_unit_id && record.sub_unit_id !== filter.sub_unit_id) return false;
  if (filter.work_group_id && record.work_group_id !== filter.work_group_id) return false;
  return true;
}

const matches = (values: string[] | undefined, value: string | null | undefined) => !values?.length || values.includes(value ?? "");

/** Urutan: employee | start_date | submitted_at ("-" = turun); bawaan terbaru dulu. */
function sortRows(rows: RequestRecord[], sort: string): RequestRecord[] {
  const key = sort.replace(/^-/, "") || "submitted_at";
  const direction = !sort || sort.startsWith("-") ? -1 : 1;
  const valueOf = (record: RequestRecord) =>
    key === "employee" ? record.employee.name : key === "start_date" ? record.date_range.start : (record.submitted_at ?? "");
  return [...rows].sort((a, b) => valueOf(a).localeCompare(valueOf(b)) * direction);
}

export function mockListRequests(query: Partial<SelfServiceRequestQuery>, scopeSubUnitId: string | null = null): MockResult<SelfServiceRequestPage> {
  const search = (query.search ?? "").toLowerCase();
  const filtered = getRequests()
    .filter((record) => inFilter(record, query, scopeSubUnitId))
    .filter(
      (record) =>
        !search ||
        [record.employee.name, record.employee.nik, record.employee.registration_number, record.number].some((text) => text?.toLowerCase().includes(search)),
    )
    .filter((record) => matches(query.type, record.type))
    .filter((record) => matches(query.status, record.status))
    .filter((record) => matches(query.position_title, record.employee.position_title))
    .filter((record) => matches(query.sub_unit_ids, record.sub_unit_id))
    .filter((record) => matches(query.placement_object_name, record.employee.placement_object_name))
    .filter((record) => matches(query.work_group_name, record.employee.work_group_name))
    .filter((record) => matches(query.supervisor_name, record.supervisor?.name))
    .filter((record) => matches(query.supervisor_decision, record.supervisor?.decision ?? "pending"));
  const rows = sortRows(filtered, query.sort ?? "");
  const perPage = Math.min(100, Math.max(1, query.per_page ?? 10));
  const lastPage = Math.max(1, Math.ceil(rows.length / perPage));
  const page = Math.min(Math.max(1, query.page ?? 1), lastPage);
  return success("Daftar pengajuan", {
    items: rows.slice((page - 1) * perPage, page * perPage).map(toRow),
    meta: { current_page: page, per_page: perPage, total: rows.length, last_page: lastPage },
  });
}

export function mockRequestSummary(filter: Partial<SelfServiceRequestFilter>, scopeSubUnitId: string | null = null): MockResult<SelfServiceRequestSummary> {
  const rows = getRequests().filter((record) => inFilter(record, filter, scopeSubUnitId));
  const count = (status: RequestStatus) => rows.filter((record) => record.status === status).length;
  const rejected = rows.filter((record) => record.status === "rejected");
  const bySupervisor = rejected.filter((record) => record.supervisor?.decision === "rejected").length;
  const overdue = Math.min(1, count("pending_supervisor"));
  return success("Ringkasan pengajuan", {
    pending_hr: count("pending_hr"),
    pending_supervisor: count("pending_supervisor"),
    pending_supervisor_overdue: overdue,
    approved_this_month: count("approved"),
    rejected_this_month: { total: rejected.length, by_supervisor: bySupervisor, by_hr: rejected.length - bySupervisor },
    flow: {
      submitted: rows.filter((record) => record.status !== "cancelled").length,
      pending_supervisor: count("pending_supervisor"),
      pending_hr: count("pending_hr"),
      approved: count("approved"),
      rejected: rejected.length,
      avg_process_days: 0.9,
      pending_supervisor_overdue: overdue,
      rejected_by_supervisor: bySupervisor,
      rejected_by_hr: rejected.length - bySupervisor,
    },
  });
}

/** Baca query API (`key[]` atau `key=a,b`) untuk route handler mode mock. */
export function requestQueryFromParams(params: URLSearchParams): SelfServiceRequestQuery {
  const text = (key: string) => params.get(key) ?? "";
  const list = (key: string) => [...params.getAll(`${key}[]`), ...(text(key) ? text(key).split(",") : [])];
  return {
    date_from: text("date_from"),
    date_to: text("date_to"),
    sub_unit_id: text("sub_unit_id"),
    work_group_id: text("work_group_id"),
    search: text("search"),
    type: list("type"),
    status: list("status"),
    position_title: list("position_title"),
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

export function mockGetRequest(id: string): MockResult<SelfServiceRequestDetail | null> {
  const record = getRequests().find((item) => item.id === id);
  return record ? success("Detail pengajuan", record) : failure(404, "Pengajuan tidak ditemukan.");
}

function setHrStep(record: RequestRecord, state: "done" | "rejected", actor: AuditActor, note: string | null) {
  const now = new Date().toISOString();
  record.timeline = record.timeline.map((step, index) =>
    index === 2 ? { ...step, actor_name: actor.name, at: now, note, state } : index === 3 && state === "done" ? { ...step, at: now, state: "done" } : step,
  );
}

export function mockVerifyRequest(id: string, note: string, actor: AuditActor): MockResult<SelfServiceRequestDetail | null> {
  const record = getRequests().find((item) => item.id === id);
  if (!record) return failure(404, "Pengajuan tidak ditemukan.");
  if (record.status !== "pending_hr") return failure(422, "Hanya pengajuan yang sudah disetujui atasan yang bisa diverifikasi.");
  record.status = "approved";
  setHrStep(record, "done", actor, note || null);
  recordAuditLog(actor, { action: "diubah", entity_type: "pengajuan", entity_id: record.id, entity_label: `${record.number} diverifikasi` });
  return success("Pengajuan diverifikasi", record);
}

export function mockVerifyBulk(ids: string[], note: string, actor: AuditActor): MockResult<VerifyBulkResult & { verified: string[] }> {
  const approved: { id: string }[] = [];
  const failed: { id: string; message: string }[] = [];
  for (const id of ids ?? []) {
    const result = mockVerifyRequest(id, note, actor);
    if (result.status === 200) approved.push({ id });
    else failed.push({ id, message: result.body.message });
  }
  return success(`${approved.length} pengajuan diverifikasi`, { approved, verified: approved.map((item) => item.id), failed });
}

export function mockRejectRequest(id: string, payload: RejectPayload, actor: AuditActor): MockResult<SelfServiceRequestDetail | null> {
  const record = getRequests().find((item) => item.id === id);
  if (!record) return failure(404, "Pengajuan tidak ditemukan.");
  if (record.status !== "pending_hr") return failure(422, "Hanya pengajuan yang menunggu verifikasi yang bisa ditolak.");
  const errors: Record<string, string[]> = {};
  if (!payload.reason_code) errors.reason_code = ["Pilih alasan penolakan."];
  if (!payload.reason?.trim()) errors.reason = ["Tulis penjelasan alasan penolakan."];
  if (Object.keys(errors).length > 0) return failure(422, "Alasan penolakan wajib diisi.", errors);
  record.status = "rejected";
  setHrStep(record, "rejected", actor, payload.reason.trim());
  recordAuditLog(actor, { action: "diubah", entity_type: "pengajuan", entity_id: record.id, entity_label: `${record.number} ditolak` });
  return success("Pengajuan ditolak", record);
}
