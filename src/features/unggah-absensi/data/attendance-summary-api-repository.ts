/**
 * ISI KONTRAK AttendanceSummaryRepository: mengambil rekap daftar hadir lewat
 * route handler /api/attendance-summaries (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat unggah-absensi.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createAttendanceSummaryApiRepository(httpClient);
 *   const rows = await repository.list({ period: "2026-10", employee_category: "casual" });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { AttendanceSummaryRow } from "../domain/attendance";
import type { AttendanceSummaryRepository } from "../domain/attendance-summary-repository";

const BASE_PATH = "/api/attendance-summaries";

export function createAttendanceSummaryApiRepository(http: HttpClient): AttendanceSummaryRepository {
  return {
    async list(query) {
      return (await http.get<AttendanceSummaryRow[]>(withQuery(BASE_PATH, { ...query }))).data;
    },
  };
}
