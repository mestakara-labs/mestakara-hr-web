/**
 * ISI KONTRAK EmployeeAttendanceRepository: mengambil & mengoreksi absensi satu karyawan lewat
 * route handler /api/employees/{id}/attendance (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat unggah-absensi.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createEmployeeAttendanceApiRepository(httpClient);
 *   const detail = await repository.get(employeeId, { period: "2026-10" });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { EmployeeAttendanceDetail } from "../domain/attendance";
import type { EmployeeAttendanceRepository } from "../domain/employee-attendance-repository";

/** Alamat absensi satu karyawan. */
function attendancePath(employeeId: string): string {
  return `/api/employees/${employeeId}/attendance`;
}

export function createEmployeeAttendanceApiRepository(http: HttpClient): EmployeeAttendanceRepository {
  return {
    async get(employeeId, query) {
      return (await http.get<EmployeeAttendanceDetail>(withQuery(attendancePath(employeeId), { ...query }))).data;
    },

    correct(employeeId, payload) {
      return http.put<unknown>(attendancePath(employeeId), payload);
    },
  };
}
