/**
 * Pengganti backend RIWAYAT ABSENSI PER KARYAWAN (Bagian F) selama AUTH_MOCK=true.
 *
 *   GET /employees/{id}/attendance-calendar?month=YYYY-MM
 *   GET /employees/{id}/attendance-records?date_from=&date_to=
 *   GET /employees/{id}/attendance-records/{date}
 *
 * Semua dihitung dari baris Rekap Daftar Hadir mock (attendance-record-mock.ts), jadi isinya selalu sama dengan tabel rekap.
 */
import type { AttendanceRecord } from "@/features/rekap-hadir/domain/attendance-record";
import type {
  AttendanceCalendar,
  AttendanceDayDetail,
  CalendarDay,
  CalendarDayStatus,
  DayClockDetail,
  EmployeeRecords,
} from "@/features/rekap-hadir/domain/employee-attendance";

import { toEmployeeIdentity } from "../employee-identity-mock";
import { failure, success, type MockResult } from "../mock-response";
import { todayText } from "../schedule-store";
import { mockDatesBetween, mockEmployeeRecordsInRange, mockSeedOf, moodOf } from "./attendance-record-mock";

const DEVICES = ["Samsung Galaxy A15", "Xiaomi Redmi 13C", "Oppo A58", "Vivo Y17s"];

/** Tolak karyawan di luar subunit Admin Sub Unit. */
function outOfScope(employeeId: string, scopeSubUnitId: string | null): boolean {
  if (!scopeSubUnitId) return false;
  return toEmployeeIdentity(employeeId)?.sub_unit?.id !== scopeSubUnitId;
}

function statusOf(record: AttendanceRecord): CalendarDayStatus {
  switch (record.attendance_code) {
    case "S":
      return "sick";
    case "I":
      return "permit";
    case "C":
      return "leave";
    case "L":
      return "off";
    case "K":
    case "DW":
      if (record.clock_in?.note.code === "late") return "late";
      if (record.flags.includes("outside_area")) return "outside_area";
      return "present";
    default:
      return "absent";
  }
}

export function mockAttendanceCalendar(employeeId: string, month: string, scopeSubUnitId: string | null): MockResult<AttendanceCalendar | null> {
  const identity = toEmployeeIdentity(employeeId);
  if (!identity || outOfScope(employeeId, scopeSubUnitId)) return failure(404, "Karyawan tidak ditemukan.");

  const first = `${month}-01`;
  const lastDay = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  const last = `${month}-${String(lastDay).padStart(2, "0")}`;
  const today = todayText();
  const records = new Map(mockEmployeeRecordsInRange(employeeId, first, last).map((record) => [record.date, record]));
  const summary = { present: 0, late: 0, outside_area: 0, permit_sick_leave: 0, absent: 0, holiday: 0 };

  const days: CalendarDay[] = mockDatesBetween(first, last).map((date) => {
    const record = records.get(date);
    const sunday = new Date(`${date}T00:00:00`).getDay() === 0;
    let status: CalendarDayStatus;
    if (record) status = statusOf(record);
    else if (date >= today) status = sunday ? "off" : "upcoming";
    else status = "off";

    if (status === "present") summary.present++;
    if (status === "late") {
      summary.present++;
      summary.late++;
    }
    if (status === "outside_area") {
      summary.present++;
      summary.outside_area++;
    }
    if (status === "permit" || status === "sick" || status === "leave") summary.permit_sick_leave++;
    if (status === "absent") summary.absent++;

    return {
      date,
      status,
      code: record?.attendance_code ?? (sunday ? "L" : null),
      clock_in: record?.clock_in?.time ?? null,
      clock_out: record?.clock_out?.time ?? null,
      is_today: date === today,
    };
  });

  return success("Kalender absensi karyawan.", {
    employee: { ...identity, supervisor_name: "Dewi Lestari" },
    has_attendance_feature: true,
    month,
    days,
    summary,
  });
}

export function mockEmployeeRecords(
  employeeId: string,
  dateFrom: string,
  dateTo: string,
  scopeSubUnitId: string | null,
): MockResult<EmployeeRecords | null> {
  if (!toEmployeeIdentity(employeeId) || outOfScope(employeeId, scopeSubUnitId)) return failure(404, "Karyawan tidak ditemukan.");
  if (!dateFrom || !dateTo) return failure(422, "Tanggal wajib diisi.", { date_from: ["Tanggal awal wajib diisi"] });

  const rows = mockEmployeeRecordsInRange(employeeId, dateFrom, dateTo).sort((a, b) => b.date.localeCompare(a.date));
  const summary = { work_days: 0, present: 0, late: 0, outside_area: 0, permit_sick_leave: 0, absent: 0 };
  for (const row of rows) {
    if (row.attendance_code === "L") continue;
    summary.work_days++;
    if (row.attendance_code === "K" || row.attendance_code === "DW") summary.present++;
    else if (["I", "S", "C"].includes(row.attendance_code ?? "")) summary.permit_sick_leave++;
    else summary.absent++;
    if (row.clock_in?.note.code === "late") summary.late++;
    if (row.flags.includes("outside_area")) summary.outside_area++;
  }

  return success("Riwayat absensi karyawan.", {
    summary,
    items: rows.map((row) => {
      const { employee, ...rest } = row;
      void employee;
      return rest;
    }),
  });
}

/** Menit antara "HH:MM" dan "HH:MM". */
function minutesBetween(from: string, to: string): number {
  const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  return Math.max(0, toMinutes(to) - toMinutes(from));
}

export function mockAttendanceDay(employeeId: string, date: string, scopeSubUnitId: string | null): MockResult<AttendanceDayDetail | null> {
  if (outOfScope(employeeId, scopeSubUnitId)) return failure(404, "Karyawan tidak ditemukan.");
  const record = mockEmployeeRecordsInRange(employeeId, date, date)[0];
  if (!record || (!record.clock_in && !record.clock_out && !record.attendance_code)) {
    return failure(404, "Tidak ada absen pada tanggal ini.");
  }

  const device = DEVICES[mockSeedOf(employeeId) % DEVICES.length];
  const clockDetail = (clock: AttendanceRecord["clock_in"]): DayClockDetail | null => {
    if (!clock) return null;
    const fromApp = clock.event_id !== null;
    return {
      device_time: fromApp ? `${date}T${clock.time}:00+07:00` : null,
      time: clock.time,
      received_at: clock.received_at,
      sync_delay_minutes: fromApp ? clock.sync_delay_minutes : null,
      time_source: fromApp ? clock.time_source : null,
      location_name: clock.location_name,
      distance_m: clock.distance_m,
      latitude: clock.latitude,
      longitude: clock.longitude,
      accuracy_m: clock.accuracy_m,
      radius_m: fromApp ? 150 : null,
      device_name: fromApp ? device : null,
      integrity: fromApp ? { rooted: false, emulator: false, mocked_location: false, developer_mode: false } : null,
      flags: record.flags.filter((flag) => flag === "outside_area" || flag === "offline"),
    };
  };

  const hasApp = record.clock_in?.event_id != null;
  const offline = record.flags.includes("offline");
  return success("Detail absen.", {
    date,
    shift: record.shift,
    clock_in: clockDetail(record.clock_in),
    clock_out: clockDetail(record.clock_out),
    work_minutes: record.clock_in && record.clock_out ? minutesBetween(record.clock_in.time, record.clock_out.time) : null,
    mood: { clock_in: hasApp ? moodOf(record.id) : null, clock_out: null },
    review: record.review
      ? { status: record.review.status, note: null, reviewed_by: null, reviewed_at: null }
      : null,
    note: offline ? "Absen tersimpan di HP karena tidak ada sinyal, lalu terkirim otomatis." : null,
    source: record.source,
  });
}
