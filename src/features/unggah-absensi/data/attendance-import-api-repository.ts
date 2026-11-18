/**
 * ISI KONTRAK AttendanceImportRepository: mengambil status & mengirim file unggahan absensi lewat
 * route handler /api/attendance-imports/... (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat unggah-absensi.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createAttendanceImportApiRepository(httpClient);
 *   const status = await repository.getStatus({ period: "2026-10", employee_category: "casual" });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { AttendanceImportPreview, AttendanceImportStatus } from "../domain/attendance";
import type { AttendanceImportRepository } from "../domain/attendance-import-repository";

const BASE_PATH = "/api/attendance-imports";

export function createAttendanceImportApiRepository(http: HttpClient): AttendanceImportRepository {
  return {
    async getStatus(query) {
      return (await http.get<AttendanceImportStatus>(withQuery(BASE_PATH, { ...query }))).data;
    },

    async previewImport(form) {
      return (await http.postForm<AttendanceImportPreview>(`${BASE_PATH}/preview`, form)).data;
    },

    importExcel(form) {
      return http.postForm<unknown>(BASE_PATH, form);
    },

    downloadTemplate(query, fallbackFileName) {
      return http.download(withQuery(`${BASE_PATH}/template`, { ...query }), fallbackFileName);
    },
  };
}
