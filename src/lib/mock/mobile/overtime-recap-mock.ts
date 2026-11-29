/**
 * Pengganti backend REKAP LEMBUR (route handler src/app/api/overtime-recap/**) selama AUTH_MOCK=true.
 *
 *   GET /overtime-recap?date_from=&date_to=&sub_unit_id=&employment_status=&division_id=&search=&...&sort=&page=
 *   GET /overtime-recap/summary?date_from=&date_to=&sub_unit_id=&employment_status=&division_id=
 *   GET /overtime-recap/{employee}?date_from=&date_to=
 *
 * Dihitung dari lembur DISETUJUI di overtime-request-mock.ts, jadi angkanya sama dengan Approval Lembur.
 */
import type { OvertimeDetail } from "@/features/approval-lembur/domain/overtime-request";
import type {
  OvertimeRecapEmployee,
  OvertimeRecapFilter,
  OvertimeRecapItem,
  OvertimeRecapPage,
  OvertimeRecapQuery,
  OvertimeRecapSummary,
  RecapCostGroup,
} from "@/features/rekap-lembur/domain/overtime-recap";
import { addDays, mondayOf } from "@/lib/date";

import { toEmployeeIdentity } from "../employee-identity-mock";
import { failure, success, type MockResult } from "../mock-response";
import { mockOvertimeRecords } from "./overtime-request-mock";

type OvertimeRecord = OvertimeDetail & { sub_unit_id: string | null; work_group_id: string | null };

const matches = (values: string[] | undefined, value: string | null | undefined) => !values?.length || values.includes(value ?? "");

/** Lembur disetujui dalam rentang + filter halaman + cakupan Admin Sub Unit. */
function approvedIn(filter: Partial<OvertimeRecapFilter>, scopeSubUnitId: string | null): OvertimeRecord[] {
  return mockOvertimeRecords().filter(
    (record) =>
      record.status === "approved" &&
      (!filter.date_from || record.date >= filter.date_from) &&
      (!filter.date_to || record.date <= filter.date_to) &&
      (!scopeSubUnitId || record.sub_unit_id === scopeSubUnitId) &&
      (!filter.sub_unit_id || record.sub_unit_id === filter.sub_unit_id) &&
      (!filter.employment_status || record.employee.employment_status === filter.employment_status),
  );
}

const minutesOf = (record: OvertimeRecord) => record.approved?.duration_minutes ?? 0;
const costOf = (record: OvertimeRecord) => record.approved_cost ?? 0;

function perEmployee(records: OvertimeRecord[]): OvertimeRecapItem[] {
  const groups = new Map<string, OvertimeRecord[]>();
  for (const record of records) groups.set(record.employee.id, [...(groups.get(record.employee.id) ?? []), record]);
  return [...groups.values()].map((rows) => {
    const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
    const latest = sorted.at(-1)!;
    const requested = rows.reduce((sum, row) => sum + row.requested.duration_minutes, 0);
    const approved = rows.reduce((sum, row) => sum + minutesOf(row), 0);
    return {
      employee: latest.employee,
      overtime_count: rows.length,
      overtime_dates: sorted.map((row) => row.date),
      requested_minutes: requested,
      approved_minutes: approved,
      difference_minutes: approved - requested,
      hourly_rate: latest.hourly_rate,
      total_cost: rows.reduce((sum, row) => sum + costOf(row), 0),
      payroll_status: "not_included",
      payroll_period: latest.date.slice(0, 7),
    };
  });
}

function sortItems(items: OvertimeRecapItem[], sort: string): OvertimeRecapItem[] {
  const key = sort.replace(/^-/, "") || "total_cost";
  const direction = !sort || sort.startsWith("-") ? -1 : 1;
  return [...items].sort((a, b) => {
    if (key === "employee") return a.employee.name.localeCompare(b.employee.name) * direction;
    const value = (item: OvertimeRecapItem) => (key === "approved_minutes" ? item.approved_minutes : key === "overtime_count" ? item.overtime_count : (item.total_cost ?? 0));
    return (value(a) - value(b)) * direction;
  });
}

export function mockListOvertimeRecap(query: Partial<OvertimeRecapQuery>, scopeSubUnitId: string | null): MockResult<OvertimeRecapPage> {
  const search = (query.search ?? "").toLowerCase();
  const items = sortItems(
    perEmployee(approvedIn(query, scopeSubUnitId))
      .filter((item) => !search || [item.employee.name, item.employee.nik, item.employee.registration_number].some((text) => text?.toLowerCase().includes(search)))
      .filter((item) => matches(query.employment_statuses, item.employee.employment_status))
      .filter((item) => matches(query.position_title, item.employee.position_title))
      .filter((item) => matches(query.division_name, item.employee.division_name))
      .filter((item) => matches(query.sub_unit_ids, item.employee.sub_unit?.id))
      .filter((item) => matches(query.placement_object_name, item.employee.placement_object_name))
      .filter((item) => matches(query.work_group_name, item.employee.work_group_name))
      .filter((item) => matches(query.payroll_status, item.payroll_status)),
    query.sort ?? "",
  );
  const perPage = Math.min(100, Math.max(1, query.per_page ?? 10));
  const lastPage = Math.max(1, Math.ceil(items.length / perPage));
  const page = Math.min(Math.max(1, query.page ?? 1), lastPage);
  return success("Rekap lembur.", {
    items: items.slice((page - 1) * perPage, page * perPage),
    meta: {
      current_page: page,
      per_page: perPage,
      total: items.length,
      last_page: lastPage,
      totals: {
        overtime_count: items.reduce((sum, item) => sum + item.overtime_count, 0),
        requested_minutes: items.reduce((sum, item) => sum + item.requested_minutes, 0),
        approved_minutes: items.reduce((sum, item) => sum + item.approved_minutes, 0),
        total_cost: items.reduce((sum, item) => sum + (item.total_cost ?? 0), 0),
      },
    },
  });
}

function costGroups(records: OvertimeRecord[], key: (record: OvertimeRecord) => { id?: string | null; name: string | null }): RecapCostGroup[] {
  const groups = new Map<string, RecapCostGroup>();
  for (const record of records) {
    const { id, name } = key(record);
    const mapKey = `${id ?? ""}|${name ?? ""}`;
    const group = groups.get(mapKey) ?? { id: id ?? null, name, cost: 0, minutes: 0, count: 0 };
    group.cost = (group.cost ?? 0) + costOf(record);
    group.minutes += minutesOf(record);
    group.count = (group.count ?? 0) + 1;
    groups.set(mapKey, group);
  }
  return [...groups.values()].sort((a, b) => (b.cost ?? 0) - (a.cost ?? 0));
}

/** Rentang yang sama di bulan sebelumnya, dipotong ke akhir bulan (keputusan pemilik, Tambahan D). */
function previousMonthRange(from: string, to: string): { from: string; to: string } {
  const shift = (date: string) => {
    const year = Number(date.slice(0, 4));
    const month = Number(date.slice(5, 7)) - 2; // bulan sebelumnya, indeks 0
    const target = new Date(year, month, 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    const day = Math.min(Number(date.slice(8, 10)), lastDay);
    return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };
  return { from: shift(from), to: shift(to) };
}

export function mockOvertimeRecapSummary(filter: Partial<OvertimeRecapFilter>, scopeSubUnitId: string | null): MockResult<OvertimeRecapSummary> {
  const from = filter.date_from ?? "";
  const to = filter.date_to ?? "";
  const rows = approvedIn(filter, scopeSubUnitId);
  const previousRange = previousMonthRange(from, to);
  const previous = approvedIn({ ...filter, date_from: previousRange.from, date_to: previousRange.to }, scopeSubUnitId);
  const cost = rows.reduce((sum, row) => sum + costOf(row), 0);
  const previousCost = previous.reduce((sum, row) => sum + costOf(row), 0);
  const counts = perEmployee(rows).map((item) => item.overtime_count);

  const weeks: OvertimeRecapSummary["cost_by_week"] = [];
  for (let week = mondayOf(from); week <= to; week = addDays(week, 7)) {
    const start = week < from ? from : week;
    const end = addDays(week, 6) > to ? to : addDays(week, 6);
    const inWeek = rows.filter((row) => row.date >= start && row.date <= end);
    weeks.push({ week_start: start, week_end: end, cost: inWeek.reduce((sum, row) => sum + costOf(row), 0), minutes: inWeek.reduce((sum, row) => sum + minutesOf(row), 0) });
  }

  return success("Ringkasan rekap lembur.", {
    total_minutes: rows.reduce((sum, row) => sum + minutesOf(row), 0),
    total_cost: cost,
    employees_count: counts.length,
    previous_period: {
      date_from: previousRange.from,
      date_to: previousRange.to,
      total_minutes: previous.reduce((sum, row) => sum + minutesOf(row), 0),
      total_cost: previousCost,
      change_rate: previousCost === 0 ? null : Math.round(((cost - previousCost) / previousCost) * 1000) / 10,
      employees_count: new Set(previous.map((row) => row.employee.id)).size,
      overtime_count: previous.length,
    },
    cost_by_sub_unit: costGroups(rows, (row) => ({ id: row.employee.sub_unit?.id ?? null, name: row.employee.sub_unit?.name ?? null })),
    cost_by_week: weeks,
    requested_minutes: rows.reduce((sum, row) => sum + row.requested.duration_minutes, 0),
    overtime_count: rows.length,
    cost_by_employment_status: costGroups(rows, (row) => ({ name: row.employee.employment_status })),
    employees: {
      active_total: 186,
      once: counts.filter((count) => count === 1).length,
      twice: counts.filter((count) => count === 2).length,
      three_plus: counts.filter((count) => count >= 3).length,
      longest_minutes: rows.reduce((max, row) => Math.max(max, minutesOf(row)), 0),
    },
  });
}

export function mockOvertimeRecapEmployee(employeeId: string, dateFrom: string, dateTo: string, scopeSubUnitId: string | null): MockResult<OvertimeRecapEmployee | null> {
  const identity = toEmployeeIdentity(employeeId);
  if (!identity || (scopeSubUnitId && identity.sub_unit?.id !== scopeSubUnitId)) return failure(404, "Karyawan tidak ditemukan.");
  const all = mockOvertimeRecords().filter((record) => record.employee.id === employeeId && record.date >= dateFrom && record.date <= dateTo);
  const approved = all.filter((record) => record.status === "approved").sort((a, b) => a.date.localeCompare(b.date));
  const pending = all.filter((record) => record.status === "pending_supervisor" || record.status === "pending_hr");
  return success("Rincian rekap lembur.", {
    employee: { ...identity, supervisor_name: approved[0]?.supervisor?.name ?? null },
    items: approved.map((record) => ({
      id: record.id,
      date: record.date,
      requested: record.requested,
      approved: record.approved!,
      calculation: record.calculation.approved,
      cost: record.approved_cost,
      approved_by: { name: "Superadmin" },
      approved_at: record.timeline[2]?.at ?? null,
      is_adjusted: record.is_adjusted,
      shift: record.shift,
      clock_out_at: record.clock_out_at,
      supervisor: record.supervisor ? { name: record.supervisor.name } : null,
    })),
    pending: { count: pending.length, minutes: pending.reduce((sum, record) => sum + record.requested.duration_minutes, 0) },
    summary: {
      overtime_count: approved.length,
      requested_minutes: approved.reduce((sum, record) => sum + record.requested.duration_minutes, 0),
      approved_minutes: approved.reduce((sum, record) => sum + minutesOf(record), 0),
      total_cost: approved.reduce((sum, record) => sum + costOf(record), 0),
      requested_count: all.length,
    },
  });
}

/** Baca query API untuk route handler mode mock (`employment_status` = filter halaman bila satu nilai, saringan kolom bila banyak). */
export function recapQueryFromParams(params: URLSearchParams): OvertimeRecapQuery {
  const text = (key: string) => params.get(key) ?? "";
  const list = (key: string) => [...params.getAll(`${key}[]`), ...(text(key) && text(key).includes(",") ? text(key).split(",") : [])];
  return {
    date_from: text("date_from"),
    date_to: text("date_to"),
    sub_unit_id: text("sub_unit_id"),
    employment_status: text("employment_status").includes(",") ? "" : text("employment_status"),
    division_id: text("division_id"),
    search: text("search"),
    employment_statuses: list("employment_status"),
    position_title: list("position_title"),
    division_name: list("division_name"),
    sub_unit_ids: list("sub_unit_ids"),
    placement_object_name: list("placement_object_name"),
    work_group_name: list("work_group_name"),
    payroll_status: list("payroll_status"),
    sort: text("sort"),
    page: Number(text("page")) || 1,
    per_page: Number(text("per_page")) || 10,
  };
}
