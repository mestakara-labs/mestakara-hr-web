/**
 * ISI KONTRAK EmployeeAttendanceRepository lewat route handler /api/employees/{id}/attendance-* (mock atau Laravel).
 */
import { ApiError, type HttpClient } from "@/lib/http-client";
import { withListQuery } from "@/lib/query-string";

import type { AttendanceCalendar, AttendanceDayDetail, EmployeeRecordRow, EmployeeRecords } from "../domain/employee-attendance";
import type { EmployeeAttendanceRepository } from "../domain/employee-attendance-repository";

const basePath = (employeeId: string) => `/api/employees/${encodeURIComponent(employeeId)}`;

/** Sama seperti Rekap Daftar Hadir: absen berisi jam null (hari tidak hadir) dijadikan null. */
function normalizeRow(row: EmployeeRecordRow): EmployeeRecordRow {
  return {
    ...row,
    clock_in: row.clock_in?.time ? row.clock_in : null,
    clock_out: row.clock_out?.time ? row.clock_out : null,
  };
}

export function createEmployeeAttendanceApiRepository(http: HttpClient): EmployeeAttendanceRepository {
  return {
    async calendar(employeeId, month) {
      return (await http.get<AttendanceCalendar>(withListQuery(`${basePath(employeeId)}/attendance-calendar`, { month }))).data;
    },

    async records(employeeId, dateFrom, dateTo) {
      const path = withListQuery(`${basePath(employeeId)}/attendance-records`, { date_from: dateFrom, date_to: dateTo });
      const data = (await http.get<EmployeeRecords>(path)).data;
      return { ...data, items: data.items.map(normalizeRow) };
    },

    async day(employeeId, date) {
      try {
        return (await http.get<AttendanceDayDetail>(`${basePath(employeeId)}/attendance-records/${date}`)).data;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },

    exportExcel(employeeId, dateFrom, dateTo, fallbackFileName) {
      const path = withListQuery(`${basePath(employeeId)}/attendance-records/export`, { date_from: dateFrom, date_to: dateTo });
      return http.download(path, fallbackFileName);
    },
  };
}
