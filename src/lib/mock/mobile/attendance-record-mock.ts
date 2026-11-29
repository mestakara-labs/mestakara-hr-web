/**
 * Pengganti backend REKAP DAFTAR HADIR (route handler src/app/api/attendance-records/**) selama AUTH_MOCK=true.
 *
 *   GET /attendance-records?date_from=&date_to=&...   satu halaman baris (satu karyawan per tanggal)
 *   GET /attendance-records/summary?date_from=&date_to=&sub_unit_id=&work_group_id=
 *
 * Baris dibuat dengan pola tetap (bukan acak) untuk anggota regu aktif, Senin–Sabtu sampai hari ini. Absen bertanda dari
 * flagged-mock.ts ditempel ke baris yang sama, jadi tanda & status tinjauannya selalu sama dengan halaman tinjauan.
 */
import type { FlaggedAttendance } from "@/features/absen-bertanda/domain/flagged-attendance";
import { MOODS } from "@/features/mood/domain/mood-rules";
import type {
  AttendanceRecord,
  AttendanceRecordFilter,
  AttendanceRecordPage,
  AttendanceRecordQuery,
  AttendanceRecordSummary,
  ClockNoteCode,
  RankedEmployee,
  RecordClock,
  RecordFlag,
  SubUnitAttendance,
} from "@/features/rekap-hadir/domain/attendance-record";
import { CLOCK_NOTE_LABEL } from "@/features/rekap-hadir/domain/attendance-record-rules";
import type { ReviewStatus } from "@/features/absen-bertanda/domain/flagged-attendance";

import { toEmployeeIdentity } from "../employee-identity-mock";
import { success, type MockResult } from "../mock-response";
import { getScheduleStore, todayText } from "../schedule-store";
import { getLocationStore } from "./location-store";
import { flaggedEventsInRange } from "./flagged-mock";
import { activeManualFor } from "./manual-attendance-mock";

/** Shift contoh bila regu tidak punya shift pagi di master. */
const FALLBACK_SHIFT = { code: "P", name: "Pagi", start: "07:00", end: "14:00" };

/** Toleransi terlambat (menit); di backend berupa pengaturan. */
const LATE_TOLERANCE = 10;

/** Status tinjauan dari yang paling perlu perhatian. */
const REVIEW_PRIORITY: ReviewStatus[] = ["needs_correction", "pending", "awaiting_supervisor", "corrected", "reviewed"];

function seedOf(text: string): number {
  return [...text].reduce((sum, char, index) => (sum + char.charCodeAt(0) * (index + 7)) % 100_003, 0);
}

function datesBetween(from: string, to: string): string[] {
  const result: string[] = [];
  const cursor = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  while (cursor <= end && result.length < 400) {
    const year = cursor.getFullYear();
    const month = String(cursor.getMonth() + 1).padStart(2, "0");
    const day = String(cursor.getDate()).padStart(2, "0");
    result.push(`${year}-${month}-${day}`);
    cursor.setDate(cursor.getDate() + 1);
  }
  return result;
}

/** "07:00" + 25 menit -> "07:25". */
function addMinutes(time: string, minutes: number): string {
  const [hour, minute] = time.split(":").map(Number);
  const total = hour * 60 + minute + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(((total % 60) + 60) % 60).padStart(2, "0")}`;
}

function note(code: ClockNoteCode, minutes = 0) {
  const label = code === "late" || code === "early_leave" ? `${CLOCK_NOTE_LABEL[code]} ${minutes} menit` : CLOCK_NOTE_LABEL[code];
  return { code, minutes, label };
}

/** Semua baris rekap dalam rentang (sebelum disaring kolom). */
function buildRecords(filter: AttendanceRecordFilter, scopeSubUnitId: string | null): AttendanceRecord[] {
  const { workGroups, groupMembers } = getScheduleStore();
  const { locations, links } = getLocationStore();
  const lastDate = filter.date_to < todayText() ? filter.date_to : todayText();
  const dates = datesBetween(filter.date_from, lastDate).filter((date) => new Date(`${date}T00:00:00`).getDay() !== 0);
  const flagged = flaggedEventsInRange(filter.date_from, lastDate);
  const records: AttendanceRecord[] = [];

  for (const group of workGroups) {
    if (filter.work_group_id && group.id !== filter.work_group_id) continue;
    const location = locations.find((item) => links.some((link) => link.group_id === group.id && link.location_id === item.id));

    for (const member of groupMembers.filter((item) => item.group_id === group.id)) {
      for (const date of dates) {
        if (member.start_date > date || (member.end_date !== null && member.end_date < date)) continue;
        const employee = toEmployeeIdentity(member.employee_id, date);
        if (!employee) continue;
        const subUnitId = employee.sub_unit?.id ?? "";
        if (scopeSubUnitId && subUnitId !== scopeSubUnitId) continue;
        if (filter.sub_unit_id && subUnitId !== filter.sub_unit_id) continue;

        const events = flagged.filter((event) => event.employee.id === member.employee_id && event.date === date);
        records.push(buildRecord(member.employee_id, date, employee, location ?? null, events));
      }
    }
  }
  return records;
}

function buildRecord(
  employeeId: string,
  date: string,
  employee: AttendanceRecord["employee"],
  location: { name: string; latitude: number; longitude: number; radius_m: number } | null,
  events: FlaggedAttendance[],
): AttendanceRecord {
  const seed = seedOf(`${employeeId}-${date}`);
  const shift = FALLBACK_SHIFT;
  const id = `ar-${employeeId}-${date}`;
  const base = { id, employee, date, shift, manual_attendance_id: null };

  // Absen manual oleh admin menggantikan absen hari itu (tanda Manual, tanpa cek area).
  const manual = activeManualFor(employeeId, date);
  if (manual) {
    const manualClock = (time: string | null, kind: "in" | "out"): RecordClock | null =>
      time
        ? {
            event_id: null,
            time,
            time_source: "server",
            received_at: manual.created_at,
            sync_delay_minutes: 0,
            location_name: manual.location_name,
            latitude: null,
            longitude: null,
            distance_m: null,
            accuracy_m: null,
            inside_area: null,
            note:
              kind === "in"
                ? time > addMinutes(shift.start, LATE_TOLERANCE)
                  ? note("late", Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) - (Number(shift.start.slice(0, 2)) * 60 + Number(shift.start.slice(3))))
                  : note("on_time")
                : note("on_time"),
          }
        : null;
    return {
      ...base,
      manual_attendance_id: manual.id,
      mode: manual.location_mode === "field_duty" ? "field_duty" : "regular",
      attendance_code: "K",
      source: "manual",
      clock_in: manualClock(manual.clock_in, "in"),
      clock_out: manualClock(manual.clock_out, "out"),
      flags: ["manual"],
      recorded_by: { type: "admin", name: manual.created_by.name },
      review: null,
    };
  }

  // Tidak hadir: Sakit / Izin / Cuti / Mangkir (sekitar 1 dari 10 hari).
  const absence = ["S", "I", "C", "M"][seed % 40] as string | undefined;
  if (absence && events.length === 0) {
    return {
      ...base,
      mode: "regular",
      attendance_code: absence,
      source: absence === "M" ? "import" : "mobile",
      clock_in: null,
      clock_out: null,
      flags: [],
      recorded_by: { type: "self", name: null },
      review: null,
    };
  }

  const fieldDuty = seed % 60 === 7 || events.some((event) => event.flags.includes("field_duty"));
  const lateMinutes = seed % 9 === 0 ? LATE_TOLERANCE + 1 + (seed % 25) : 0;
  const clockInTime = addMinutes(shift.start, lateMinutes > 0 ? lateMinutes : -(seed % 15));
  const noClockOut = seed % 23 === 0;
  const earlyMinutes = !noClockOut && seed % 13 === 0 ? 10 + (seed % 20) : 0;
  const clockOutTime = addMinutes(shift.end, earlyMinutes > 0 ? -earlyMinutes : seed % 20);

  const clock = (time: string, noteValue: RecordClock["note"], event?: FlaggedAttendance): RecordClock => {
    if (event) {
      return {
        event_id: event.id,
        time: new Date(event.occurred_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }),
        time_source: event.time_source,
        received_at: event.received_at,
        sync_delay_minutes: event.sync_delay_minutes,
        location_name: event.location.name,
        latitude: event.location.event_latitude,
        longitude: event.location.event_longitude,
        distance_m: event.location.distance_m,
        accuracy_m: event.location.accuracy_m,
        inside_area: event.location.distance_m === null ? null : !event.flags.includes("outside_area"),
        note: noteValue,
      };
    }
    const distance = fieldDuty ? null : 8 + (seed % 60);
    return {
      event_id: `ev-${id}-${time}`,
      time,
      time_source: "server",
      received_at: `${date}T${time}:00+07:00`,
      sync_delay_minutes: 0,
      location_name: fieldDuty ? "Dinas Prov. Jabar, Bandung" : (location?.name ?? null),
      latitude: fieldDuty ? -6.90248 : (location?.latitude ?? -6.7018) + (distance ?? 0) / 111_000,
      longitude: fieldDuty ? 107.61881 : (location?.longitude ?? 106.9753) + (distance ?? 0) / 222_000,
      distance_m: distance,
      accuracy_m: 6 + (seed % 20),
      inside_area: distance === null ? null : true,
      note: noteValue,
    };
  };

  const inEvent = events.find((event) => event.event_type === "clock_in");
  const outEvent = events.find((event) => event.event_type === "clock_out");
  const flags = [...new Set<RecordFlag>([...events.flatMap((event) => event.flags), ...(fieldDuty ? (["field_duty"] as const) : [])])];
  const supervisorEvent = events.find((event) => event.recorded_by);
  const statuses = events.map((event) => event.review.status);
  const worst = REVIEW_PRIORITY.find((status) => statuses.includes(status));

  return {
    ...base,
    mode: fieldDuty ? "field_duty" : "regular",
    attendance_code: "K",
    source: supervisorEvent ? "supervisor" : "mobile",
    clock_in: clock(clockInTime, lateMinutes > 0 ? note("late", lateMinutes) : note("on_time"), inEvent),
    clock_out: noClockOut && !outEvent ? null : clock(clockOutTime, earlyMinutes > 0 ? note("early_leave", earlyMinutes) : note("on_time"), outEvent),
    flags,
    recorded_by: supervisorEvent?.recorded_by
      ? { type: "supervisor", name: supervisorEvent.recorded_by.name }
      : { type: "self", name: employee.name },
    review: worst ? { status: worst, events: events.map((event) => ({ id: event.id, status: event.review.status })) } : null,
  };
}

/** Catatan pulang untuk saringan: tidak absen pulang dihitung dari clock_out kosong. */
function clockOutNoteOf(record: AttendanceRecord): ClockNoteCode {
  if (!record.clock_in) return "absent";
  return record.clock_out?.note.code ?? "no_clock_out";
}

function matchesColumns(record: AttendanceRecord, query: AttendanceRecordQuery): boolean {
  const text = query.search.trim().toLowerCase();
  const employee = record.employee;
  const has = (list: string[], value: string | null | undefined) => list.length === 0 || (value != null && list.includes(value));
  if (text && ![employee.name, employee.nik, employee.registration_number].some((value) => value?.toLowerCase().includes(text))) return false;
  if (!has(query.position_title, employee.position_title)) return false;
  if (!has(query.sub_unit_ids, employee.sub_unit?.id)) return false;
  if (!has(query.placement_object_name, employee.placement_object_name)) return false;
  if (!has(query.work_group_name, employee.work_group_name)) return false;
  if (!has(query.mode, record.mode)) return false;
  if (!has(query.clock_in_note, record.clock_in?.note.code ?? "absent")) return false;
  if (!has(query.clock_out_note, clockOutNoteOf(record))) return false;
  if (query.flags.length > 0 && !record.flags.some((flag) => query.flags.includes(flag))) return false;
  if (!has(query.recorded_by, record.recorded_by?.type)) return false;
  if (!has(query.review_status, record.review?.status)) return false;
  return true;
}

function sortRecords(records: AttendanceRecord[], sort: string): AttendanceRecord[] {
  const descending = sort.startsWith("-") || sort === "";
  const key = sort.replace(/^-/, "") || "date";
  const valueOf = (record: AttendanceRecord): string | number => {
    if (key === "employee") return record.employee.name;
    if (key === "clockInDistance") return record.clock_in?.distance_m ?? -1;
    if (key === "clockOutDistance") return record.clock_out?.distance_m ?? -1;
    return `${record.date} ${record.employee.name}`;
  };
  return [...records].sort((a, b) => {
    const [left, right] = [valueOf(a), valueOf(b)];
    const result = typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right));
    return descending ? -result : result;
  });
}

export function mockListAttendanceRecords(query: AttendanceRecordQuery, scopeSubUnitId: string | null): MockResult<AttendanceRecordPage> {
  const all = sortRecords(buildRecords(query, scopeSubUnitId).filter((record) => matchesColumns(record, query)), query.sort);
  const perPage = Math.max(1, query.per_page || 10);
  const lastPage = Math.max(1, Math.ceil(all.length / perPage));
  const page = Math.min(Math.max(1, query.page || 1), lastPage);
  return success("Rekap daftar hadir", {
    items: all.slice((page - 1) * perPage, page * perPage),
    meta: { current_page: page, per_page: perPage, total: all.length, last_page: lastPage },
  });
}

const rate = (part: number, total: number) => (total === 0 ? 0 : Math.round((part / total) * 1000) / 10);

export function mockAttendanceRecordSummary(filter: AttendanceRecordFilter, scopeSubUnitId: string | null): MockResult<AttendanceRecordSummary> {
  const records = buildRecords(filter, scopeSubUnitId);
  const present = records.filter((record) => record.clock_in !== null);
  const late = present.filter((record) => record.clock_in?.note.code === "late");
  const count = (code: string) => records.filter((record) => record.attendance_code === code).length;
  const flagged = records.filter((record) => record.flags.length > 0);
  const unreviewed = records.filter((record) => record.review && ["pending", "awaiting_supervisor"].includes(record.review.status));
  const days = new Set(records.map((record) => record.date)).size;

  // Per subunit.
  const groups = new Map<string, AttendanceRecord[]>();
  records.forEach((record) => {
    const key = record.employee.sub_unit?.id ?? "-";
    groups.set(key, [...(groups.get(key) ?? []), record]);
  });
  const statsOf = (items: AttendanceRecord[]): Omit<SubUnitAttendance, "id" | "name"> => {
    const presentItems = items.filter((record) => record.clock_in !== null);
    const lateItems = presentItems.filter((record) => record.clock_in?.note.code === "late");
    return {
      employees: new Set(items.map((record) => record.employee.id)).size,
      attendance_rate: rate(presentItems.length, items.length),
      punctuality_rate: rate(presentItems.length - lateItems.length, presentItems.length),
      late: lateItems.length,
      early_leave: presentItems.filter((record) => record.clock_out?.note.code === "early_leave").length,
      absent: items.length - presentItems.length,
      without_notice: items.filter((record) => record.attendance_code === "M").length,
      unreviewed: items.filter((record) => record.review && ["pending", "awaiting_supervisor"].includes(record.review.status)).length,
    };
  };
  const bySubUnit = [...groups].map(([id, items]) => ({ id, name: items[0].employee.sub_unit?.name ?? "-", ...statsOf(items) }));

  // Per karyawan untuk peringkat.
  const people = new Map<string, AttendanceRecord[]>();
  records.forEach((record) => people.set(record.employee.id, [...(people.get(record.employee.id) ?? []), record]));
  const personal = [...people.values()].map((items) => {
    const presentItems = items.filter((record) => record.clock_in !== null);
    const lateItems = presentItems.filter((record) => record.clock_in?.note.code === "late");
    return {
      employee: items[0].employee,
      scheduled_days: items.length,
      present_days: presentItems.length,
      on_time_days: presentItems.length - lateItems.length,
      attendance_rate: rate(presentItems.length, items.length),
      late_count: lateItems.length,
      avg_late_minutes: lateItems.length
        ? Math.round(lateItems.reduce((sum, record) => sum + (record.clock_in?.note.minutes ?? 0), 0) / lateItems.length)
        : 0,
      without_notice: items.filter((record) => record.attendance_code === "M").length,
    };
  });
  const top = (list: typeof personal, take: (item: (typeof personal)[number]) => RankedEmployee) => list.slice(0, 5).map(take);

  return success("Ringkasan rekap daftar hadir", {
    attendance: {
      rate: rate(present.length, records.length),
      present_days: present.length,
      scheduled_days: records.length,
      from_app: present.filter((record) => record.source === "mobile").length,
      manual: present.filter((record) => record.source === "manual").length,
      field_duty: present.filter((record) => record.mode === "field_duty").length,
      avg_present_per_day: days ? Math.round(present.length / days) : 0,
    },
    punctuality: {
      rate: rate(present.length - late.length, present.length),
      on_time: present.length - late.length,
      late: late.length,
      avg_late_minutes: late.length ? Math.round(late.reduce((sum, record) => sum + (record.clock_in?.note.minutes ?? 0), 0) / late.length) : 0,
      early_leave: present.filter((record) => record.clock_out?.note.code === "early_leave").length,
      no_clock_out: present.filter((record) => record.clock_out === null).length,
    },
    absence: {
      days: records.length - present.length,
      rate: rate(records.length - present.length, records.length),
      permit: count("I"),
      sick: count("S"),
      leave: count("C"),
      without_notice: count("M"),
    },
    needs_review: {
      unreviewed: unreviewed.length,
      flagged_total: flagged.length,
      outside_area: unreviewed.filter((record) => record.flags.includes("outside_area")).length,
      offline: unreviewed.filter((record) => record.flags.includes("offline")).length,
      rejected_period_locked: flagged.filter((record) => record.flags.includes("rejected_period_locked")).length,
      awaiting_supervisor: records.filter((record) => record.review?.status === "awaiting_supervisor").length,
    },
    by_sub_unit: bySubUnit.sort((a, b) => a.attendance_rate - b.attendance_rate),
    unit_total: statsOf(records),
    ranking: {
      most_diligent: top(
        [...personal].sort((a, b) => b.attendance_rate - a.attendance_rate || b.on_time_days - a.on_time_days),
        (item) => ({ employee: item.employee, attendance_rate: item.attendance_rate, present_days: item.present_days, scheduled_days: item.scheduled_days, on_time_days: item.on_time_days }),
      ),
      needs_attention: top(
        [...personal].sort((a, b) => a.attendance_rate - b.attendance_rate),
        (item) => ({
          employee: item.employee,
          attendance_rate: item.attendance_rate,
          present_days: item.present_days,
          scheduled_days: item.scheduled_days,
          absence_note: item.without_notice ? `${item.without_notice} tanpa ket.` : `${item.scheduled_days - item.present_days} hari tidak hadir`,
        }),
      ),
      most_late: top(
        [...personal].filter((item) => item.late_count > 0).sort((a, b) => b.late_count - a.late_count),
        (item) => ({ employee: item.employee, late_count: item.late_count, avg_late_minutes: item.avg_late_minutes }),
      ),
    },
  });
}

/** Mood contoh per baris (untuk sheet detail); di backend dari absen mobile. */
export function moodOf(recordId: string): string {
  return MOODS[seedOf(recordId) % MOODS.length].value;
}

/** Baca query API (`key` & `key[]`) menjadi AttendanceRecordQuery, untuk route handler mode mock. */
export function recordQueryFromParams(params: URLSearchParams): AttendanceRecordQuery {
  const text = (key: string) => params.get(key) ?? "";
  const list = (key: string) => params.getAll(`${key}[]`);
  return {
    date_from: text("date_from") || todayText().slice(0, 8) + "01",
    date_to: text("date_to") || todayText(),
    sub_unit_id: text("sub_unit_id"),
    work_group_id: text("work_group_id"),
    search: text("search"),
    position_title: list("position_title"),
    sub_unit_ids: list("sub_unit_ids"),
    placement_object_name: list("placement_object_name"),
    work_group_name: list("work_group_name"),
    mode: list("mode"),
    clock_in_note: list("clock_in_note"),
    clock_out_note: list("clock_out_note"),
    flags: list("flags"),
    recorded_by: list("recorded_by"),
    review_status: list("review_status"),
    sort: text("sort"),
    page: Number(text("page")) || 1,
    per_page: Number(text("per_page")) || 10,
  };
}

/** Semua baris satu karyawan dalam rentang (untuk riwayat per karyawan, Bagian F). */
export function mockEmployeeRecordsInRange(employeeId: string, dateFrom: string, dateTo: string): AttendanceRecord[] {
  return buildRecords({ date_from: dateFrom, date_to: dateTo, sub_unit_id: "", work_group_id: "" }, null).filter(
    (record) => record.employee.id === employeeId,
  );
}

/** Dipakai mock riwayat per karyawan. */
export { datesBetween as mockDatesBetween, seedOf as mockSeedOf };
