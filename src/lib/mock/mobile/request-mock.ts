/**
 * Pengganti backend VERIFIKASI PENGAJUAN (route handler src/app/api/self-service-requests/**) selama AUTH_MOCK=true.
 *
 *   GET  /self-service-requests?type=&status=&sub_unit_id=&period=&search=&page=&per_page=
 *   GET  /self-service-requests/summary?period=
 *   GET  /self-service-requests/{id}
 *   POST /self-service-requests/{id}/verify    { note }
 *   POST /self-service-requests/{id}/reject    { reason_code, reason, note_for_employee }
 *   POST /self-service-requests/verify-bulk    { ids }
 */
import type {
  RejectPayload,
  RequestStatus,
  RequestType,
  SelfServiceRequest,
  SelfServiceRequestDetail,
  SelfServiceRequestPage,
  SelfServiceRequestQuery,
  SelfServiceRequestSummary,
} from "@/features/pengajuan/domain/self-service-request";
import { addDays, toDateText } from "@/lib/date";

import { recordAuditLog, type AuditActor } from "../audit-log-mock";
import { failure, success, type MockResult } from "../mock-response";
import { getStore, toEmployeeProfileResource } from "../organization-store";
import { getScheduleStore } from "../schedule-store";

interface RequestRecord extends SelfServiceRequestDetail {
  sub_unit_id: string | null;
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
      employee: { id: employee.id, name: employee.name, position_title: profile.position?.title ?? null, work_group_name: group?.name ?? null },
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
      submitted_at: submittedAt,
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
      attachments: template.attachment ? [{ name: `${template.attachment.toLowerCase().replaceAll(" ", "-")}.pdf`, size: "184 KB", url: `/api/self-service-requests/req-${index + 1}/attachments/file-1` }] : [],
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
          step: "Verifikasi Admin SDM",
          actor_name: status === "approved" || (status === "rejected" && index % 2 === 0) ? "Admin SDM" : null,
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
      leave_accumulation:
        template.type === "leave" || template.type === "permit"
          ? {
              year: Number(start.slice(0, 4)),
              items: [
                { name: "Cuti Tahunan", days: 3 + (template.type === "leave" ? template.days : 0), hours: null },
                { name: "Sakit", days: 2 + (template.type === "permit" ? template.days : 0), hours: null },
                { name: "Datang Terlambat", days: 0, hours: 2 },
              ],
              this_request_days: template.days,
            }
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
  const { id, number, type, employee, summary, date_range, time_range, supervisor, attachments_count, attachment_label, status } = record;
  return { id, number, type, employee, summary, date_range, time_range, supervisor, attachments_count, attachment_label, status };
}

function inPeriod(record: RequestRecord, period: string | undefined): boolean {
  return !period || record.date_range.start.startsWith(period) || record.date_range.end.startsWith(period);
}

export function mockListRequests(query: Partial<SelfServiceRequestQuery>): MockResult<SelfServiceRequestPage> {
  const search = (query.search ?? "").toLowerCase();
  const base = getRequests()
    .filter((record) => inPeriod(record, query.period))
    .filter((record) => !query.status || record.status === query.status)
    .filter((record) => !query.sub_unit_id || record.sub_unit_id === query.sub_unit_id)
    .filter((record) => !search || record.employee.name.toLowerCase().includes(search));
  const counts = {
    all: base.length,
    permit: base.filter((record) => record.type === "permit").length,
    leave: base.filter((record) => record.type === "leave").length,
    overtime: base.filter((record) => record.type === "overtime").length,
    field_duty: base.filter((record) => record.type === "field_duty").length,
  };
  const rows = base.filter((record) => !query.type || record.type === query.type);
  const perPage = Math.min(100, Math.max(1, query.per_page ?? 20));
  const lastPage = Math.max(1, Math.ceil(rows.length / perPage));
  const page = Math.min(Math.max(1, query.page ?? 1), lastPage);
  return success("Daftar pengajuan", {
    items: rows.slice((page - 1) * perPage, page * perPage).map(toRow),
    meta: { current_page: page, per_page: perPage, total: rows.length, last_page: lastPage, counts: { by_type: counts } },
  });
}

export function mockRequestSummary(period: string): MockResult<SelfServiceRequestSummary> {
  const rows = getRequests().filter((record) => inPeriod(record, period));
  const rejected = rows.filter((record) => record.status === "rejected");
  return success("Ringkasan pengajuan", {
    pending_hr: rows.filter((record) => record.status === "pending_hr").length,
    pending_supervisor: rows.filter((record) => record.status === "pending_supervisor").length,
    pending_supervisor_overdue: Math.min(2, rows.filter((record) => record.status === "pending_supervisor").length),
    approved_this_month: rows.filter((record) => record.status === "approved").length,
    rejected_this_month: {
      total: rejected.length,
      by_supervisor: rejected.filter((record) => record.supervisor?.decision === "rejected").length,
      by_hr: rejected.filter((record) => record.supervisor?.decision !== "rejected").length,
    },
  });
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

export function mockVerifyBulk(ids: string[], actor: AuditActor): MockResult<{ verified: string[]; failed: { id: string; message: string }[] }> {
  const verified: string[] = [];
  const failed: { id: string; message: string }[] = [];
  for (const id of ids ?? []) {
    const result = mockVerifyRequest(id, "", actor);
    if (result.status === 200) verified.push(id);
    else failed.push({ id, message: result.body.message });
  }
  return success(`${verified.length} pengajuan diverifikasi`, { verified, failed });
}

export function mockRejectRequest(id: string, payload: RejectPayload, actor: AuditActor): MockResult<SelfServiceRequestDetail | null> {
  const record = getRequests().find((item) => item.id === id);
  if (!record) return failure(404, "Pengajuan tidak ditemukan.");
  if (record.status !== "pending_hr") return failure(422, "Hanya pengajuan yang menunggu verifikasi SDM yang bisa ditolak.");
  const errors: Record<string, string[]> = {};
  if (!payload.reason_code) errors.reason_code = ["Pilih alasan penolakan."];
  if (!payload.reason?.trim()) errors.reason = ["Tulis penjelasan alasan penolakan."];
  if (Object.keys(errors).length > 0) return failure(422, "Alasan penolakan wajib diisi.", errors);
  record.status = "rejected";
  setHrStep(record, "rejected", actor, payload.reason.trim());
  recordAuditLog(actor, { action: "diubah", entity_type: "pengajuan", entity_id: record.id, entity_label: `${record.number} ditolak` });
  return success("Pengajuan ditolak", record);
}
