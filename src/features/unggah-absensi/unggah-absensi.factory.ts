/**
 * PERAKIT FITUR UNGGAH ABSENSI: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► create...ApiRepository ──► unggahAbsensiModule.<repository>
 *
 *   attendanceImports            unggahan Excel (status, periksa, simpan, template)
 *   attendanceSummaries          rekap daftar hadir per karyawan
 *   overtimeEntries              baris lembur (daftar, tambah, ubah, hapus)
 *   dwOvertimeTargets            ringkasan Target vs Upah Lembur DW
 *   dwOvertimeRecommendations    hitung & simpan rekomendasi lembur DW
 *   employeeAttendance           detail & koreksi absensi satu karyawan
 *
 * Halaman cukup memakai `unggahAbsensiModule`:
 *
 *   const rows = await unggahAbsensiModule.attendanceSummaries.list({ period, employee_category: "casual" });
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createUnggahAbsensiModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createAttendanceImportApiRepository } from "./data/attendance-import-api-repository";
import { createAttendanceSummaryApiRepository } from "./data/attendance-summary-api-repository";
import { createDwOvertimeRecommendationApiRepository } from "./data/dw-overtime-recommendation-api-repository";
import { createDwOvertimeTargetApiRepository } from "./data/dw-overtime-target-api-repository";
import { createEmployeeAttendanceApiRepository } from "./data/employee-attendance-api-repository";
import { createOvertimeEntryApiRepository } from "./data/overtime-entry-api-repository";

export function createUnggahAbsensiModule(http: HttpClient) {
  return {
    attendanceImports: createAttendanceImportApiRepository(http),
    attendanceSummaries: createAttendanceSummaryApiRepository(http),
    overtimeEntries: createOvertimeEntryApiRepository(http),
    dwOvertimeTargets: createDwOvertimeTargetApiRepository(http),
    dwOvertimeRecommendations: createDwOvertimeRecommendationApiRepository(http),
    employeeAttendance: createEmployeeAttendanceApiRepository(http),
  };
}

/**
 * Modul Unggah Absensi yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const unggahAbsensiModule = createUnggahAbsensiModule(httpClient);
