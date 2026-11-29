/**
 * Pengganti backend ABSEN BERTANDA (route handler src/app/api/flagged-attendances/**) selama AUTH_MOCK=true.
 *
 *   GET  /flagged-attendances?period=&flags[]=&review_status=&sub_unit_id=&work_group_id=&search=&page=&per_page=
 *   GET  /flagged-attendances/summary?period=
 *   POST /flagged-attendances/review   { ids, note }
 *
 * Datanya dibuat dengan pola tetap per periode dari anggota regu & lokasi contoh; status tinjauan disimpan.
 */
import type {
  AttendanceFlag,
  FlaggedAttendance,
  FlaggedAttendancePage,
  FlaggedAttendanceQuery,
  FlaggedAttendanceSummary,
} from "@/features/absen-bertanda/domain/flagged-attendance";
import { MOODS } from "@/features/mood/domain/mood-rules";

import type { AuditActor } from "../audit-log-mock";
import { failure, success, type MockResult } from "../mock-response";
import { getStore } from "../organization-store";
import { getScheduleStore } from "../schedule-store";
import { getLocationStore } from "./location-store";

type Review = FlaggedAttendance["review"];
const globalForMock = globalThis as typeof globalThis & { mockFlaggedReviews?: Map<string, Review> };

function reviews(): Map<string, Review> {
  globalForMock.mockFlaggedReviews ??= new Map();
  return globalForMock.mockFlaggedReviews;
}

const PATTERNS: { flags: AttendanceFlag[]; status: Review["status"] }[] = [
  { flags: ["outside_area", "offline"], status: "pending" },
  { flags: ["by_supervisor"], status: "reviewed" },
  { flags: ["offline"], status: "reviewed" },
  { flags: ["outside_area"], status: "pending" },
  { flags: ["offline", "rejected_period_locked"], status: "needs_correction" },
  { flags: ["field_duty"], status: "awaiting_supervisor" },
  { flags: ["outside_area"], status: "corrected" },
  { flags: ["by_supervisor"], status: "pending" },
];

/** Semua absen bertanda satu periode (dibuat dengan pola tetap). */
function generate(period: string): FlaggedAttendance[] {
  const { employees } = getStore();
  const { workGroups, groupMembers } = getScheduleStore();
  const { locations, links } = getLocationStore();
  const [year, month] = period.split("-").map(Number);
  if (!year || !month) return [];
  const daysInMonth = new Date(year, month, 0).getDate();
  const today = new Date();
  const lastDay = year === today.getFullYear() && month === today.getMonth() + 1 ? today.getDate() : daysInMonth;
  const result: FlaggedAttendance[] = [];

  workGroups.forEach((group, groupIndex) => {
    const members = groupMembers.filter((member) => member.group_id === group.id);
    const location = locations.find((item) => links.some((link) => link.group_id === group.id && link.location_id === item.id));
    const leader = employees.find((employee) => employee.id === group.leader_employee_id) ?? null;
    members.forEach((member, memberIndex) => {
      const employee = employees.find((item) => item.id === member.employee_id);
      if (!employee) return;
      for (let n = 0; n < 2; n += 1) {
        const seed = groupIndex * 31 + memberIndex * 7 + n * 13 + month;
        const day = 1 + (seed % Math.max(1, lastDay));
        const pattern = PATTERNS[seed % PATTERNS.length];
        const date = `${period}-${String(day).padStart(2, "0")}`;
        const clockIn = seed % 3 !== 0;
        const hour = clockIn ? 6 + (seed % 2) : 16 + (seed % 2);
        const occurred = new Date(`${date}T${String(hour).padStart(2, "0")}:${String(10 + (seed % 49)).padStart(2, "0")}:00+07:00`);
        const offline = pattern.flags.includes("offline");
        const delay = offline ? 30 + ((seed * 37) % 900) : 0;
        const received = new Date(occurred.getTime() + delay * 60000);
        const outside = pattern.flags.includes("outside_area");
        const accuracy = 8 + (seed % 40);
        const radius = location?.radius_m ?? 150;
        const distance = outside ? radius + accuracy + 40 + (seed % 200) : Math.max(5, (seed * 3) % radius);
        const baseLat = location?.latitude ?? -6.7018;
        const baseLng = location?.longitude ?? 106.9753;
        const offset = distance / 111000;
        const id = `fa-${period}-${group.id}-${member.id}-${n}`;
        const supervisor = pattern.flags.includes("by_supervisor") && leader ? { id: leader.id, name: leader.name } : null;
        const fieldDuty = pattern.flags.includes("field_duty");

        result.push({
          id,
          employee: { id: employee.id, name: employee.name, nik: employee.nik },
          work_group: { id: group.id, name: group.name },
          date,
          event_type: clockIn ? "clock_in" : "clock_out",
          shift: { name: clockIn ? "Pagi" : "Siang", start: clockIn ? "06.00" : "10.00", end: clockIn ? "14.00" : "18.00" },
          occurred_at: occurred.toISOString(),
          time_source: offline ? "device" : "server",
          received_at: received.toISOString(),
          sync_delay_minutes: delay,
          location:
            supervisor || fieldDuty
              ? {
                  name: fieldDuty ? "Dinas Pariwisata Prov. Jabar, Bandung" : null,
                  latitude: null,
                  longitude: null,
                  radius_m: null,
                  distance_m: null,
                  accuracy_m: accuracy,
                  effective_distance_m: null,
                  event_latitude: fieldDuty ? -6.9024 : baseLat + offset / 2,
                  event_longitude: fieldDuty ? 107.6186 : baseLng + offset / 2,
                }
              : {
                  name: location?.name ?? null,
                  latitude: baseLat,
                  longitude: baseLng,
                  radius_m: radius,
                  distance_m: distance,
                  accuracy_m: accuracy,
                  effective_distance_m: Math.max(0, distance - accuracy),
                  event_latitude: baseLat + offset,
                  event_longitude: baseLng + offset / 3,
                },
          flags: pattern.flags,
          recorded_by: supervisor,
          device_name: supervisor ? "Xiaomi Redmi 13C" : "Samsung Galaxy A15",
          integrity: { rooted: false, emulator: false, mocked_location: false },
          mood: supervisor ? null : MOODS[seed % MOODS.length].value,
          field_duty: fieldDuty
            ? {
                destination: "Dinas Pariwisata Prov. Jawa Barat, Bandung",
                agenda: "Mendampingi rombongan tamu wisata petik teh.",
                party: "Bidang Destinasi Wisata",
                estimated_end: "15.00 WIB",
                letter_number: "ST/AGW/112/XI/2026",
              }
            : null,
          review: reviews().get(id) ?? { status: pattern.status, note: null, reviewed_by: pattern.status === "reviewed" ? "Superadmin" : null, reviewed_at: null },
        });
      }
    });
  });

  return result.sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));
}

function subUnitOfGroup(groupId: string | undefined): string | null {
  return getScheduleStore().workGroups.find((group) => group.id === groupId)?.sub_unit_id ?? null;
}

export function mockListFlagged(
  query: Partial<FlaggedAttendanceQuery> & { period: string },
  scopeSubUnitId: string | null,
): MockResult<FlaggedAttendancePage> {
  const search = (query.search ?? "").toLowerCase();
  const flags = query.flags ?? [];
  const rows = generate(query.period).filter((row) => {
    const subUnit = subUnitOfGroup(row.work_group?.id);
    if (scopeSubUnitId && subUnit !== scopeSubUnitId) return false;
    if (query.sub_unit_id && subUnit !== query.sub_unit_id) return false;
    if (query.work_group_id && row.work_group?.id !== query.work_group_id) return false;
    if (query.review_status && row.review.status !== query.review_status) return false;
    if (flags.length > 0 && !row.flags.some((flag) => flags.includes(flag))) return false;
    if (search && !row.employee.name.toLowerCase().includes(search)) return false;
    return true;
  });
  const perPage = Math.min(100, Math.max(1, query.per_page ?? 25));
  const lastPage = Math.max(1, Math.ceil(rows.length / perPage));
  const page = Math.min(Math.max(1, query.page ?? 1), lastPage);
  return success("Absen bertanda", {
    items: rows.slice((page - 1) * perPage, page * perPage),
    meta: { current_page: page, per_page: perPage, total: rows.length, last_page: lastPage },
  });
}

export function mockFlaggedSummary(period: string, scopeSubUnitId: string | null): MockResult<FlaggedAttendanceSummary> {
  const rows = mockListFlagged({ period, per_page: 100000 }, scopeSubUnitId).body.data.items;
  const flags: AttendanceFlag[] = ["outside_area", "offline", "by_supervisor", "field_duty", "rejected_period_locked"];
  const statuses: Review["status"][] = ["pending", "reviewed", "corrected", "needs_correction", "awaiting_supervisor"];
  const offline = rows.filter((row) => row.flags.includes("offline"));
  return success("Ringkasan absen bertanda", {
    period,
    total: rows.length,
    by_flag: Object.fromEntries(flags.map((flag) => [flag, rows.filter((row) => row.flags.includes(flag)).length])) as Record<AttendanceFlag, number>,
    unreviewed: rows.filter((row) => row.review.status === "pending" || row.review.status === "awaiting_supervisor").length,
    by_status: Object.fromEntries(statuses.map((status) => [status, rows.filter((row) => row.review.status === status).length])) as Record<
      Review["status"],
      number
    >,
    average_offline_sync_delay_minutes: offline.length
      ? Math.round(offline.reduce((sum, row) => sum + row.sync_delay_minutes, 0) / offline.length)
      : null,
    supervisor_recorders: new Set(rows.map((row) => row.recorded_by?.id).filter(Boolean)).size,
  });
}

export function mockReviewFlagged(ids: string[], note: string, actor: AuditActor): MockResult<null> {
  if (!Array.isArray(ids) || ids.length === 0) return failure(422, "Pilih minimal satu absen.", { ids: ["Pilih minimal satu absen."] });
  const period = ids[0].split("-").slice(1, 3).join("-");
  const all = generate(period);
  const blocked = ids.filter((id) => all.find((row) => row.id === id)?.review.status !== "pending");
  if (blocked.length > 0) {
    return failure(422, "Sebagian absen tidak bisa ditandai ditinjau (sudah ditinjau atau perlu koreksi manual).");
  }
  const now = new Date().toISOString();
  for (const id of ids) reviews().set(id, { status: "reviewed", note: note || null, reviewed_by: actor.name, reviewed_at: now });
  return success(`${ids.length} absen ditandai sudah ditinjau`, null);
}

/** Pengganti backend `POST /flagged-attendances/direct-correction`: status -> Arahkan Koreksi. */
export function mockDirectCorrection(ids: string[], note: string, actor: AuditActor): MockResult<null> {
  if (!Array.isArray(ids) || ids.length === 0) return failure(422, "Pilih minimal satu absen.", { ids: ["Pilih minimal satu absen."] });
  const now = new Date().toISOString();
  for (const id of ids) reviews().set(id, { status: "needs_correction", note: note || null, reviewed_by: actor.name, reviewed_at: now });
  return success(`${ids.length} absen diarahkan ke koreksi manual`, null);
}

/**
 * Semua absen bertanda dalam rentang tanggal (gabungan per bulan), untuk ditempel ke baris Rekap Daftar Hadir
 * (attendance-record-mock.ts) supaya tanda & status tinjauannya sama dengan halaman tinjauan.
 */
export function flaggedEventsInRange(dateFrom: string, dateTo: string): FlaggedAttendance[] {
  const months: string[] = [];
  for (let month = dateFrom.slice(0, 7); month <= dateTo.slice(0, 7); ) {
    months.push(month);
    const [year, number] = month.split("-").map(Number);
    month = number === 12 ? `${year + 1}-01` : `${year}-${String(number + 1).padStart(2, "0")}`;
  }
  return months.flatMap(generate).filter((row) => row.date >= dateFrom && row.date <= dateTo);
}
