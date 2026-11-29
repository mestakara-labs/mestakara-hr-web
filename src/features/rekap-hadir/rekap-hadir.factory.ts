/**
 * PERAKIT FITUR REKAP DAFTAR HADIR.
 *
 *   httpClient ──► createAttendanceRecordApiRepository  ──► rekapHadirModule.repository
 *   httpClient ──► createManualAttendanceApiRepository  ──► rekapHadirModule.manualRepository
 *   httpClient ──► createEmployeeAttendanceApiRepository ──► rekapHadirModule.employeeRepository
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createAttendanceRecordApiRepository } from "./data/attendance-record-api-repository";
import { createEmployeeAttendanceApiRepository } from "./data/employee-attendance-api-repository";
import { createManualAttendanceApiRepository } from "./data/manual-attendance-api-repository";

export function createRekapHadirModule(http: HttpClient) {
  return {
    repository: createAttendanceRecordApiRepository(http),
    manualRepository: createManualAttendanceApiRepository(http),
    employeeRepository: createEmployeeAttendanceApiRepository(http),
  };
}

export const rekapHadirModule = createRekapHadirModule(httpClient);
