/**
 * ISI KONTRAK OvertimeEntryRepository: mengambil & mengirim baris lembur lewat
 * route handler /api/overtime-entries (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat unggah-absensi.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createOvertimeEntryApiRepository(httpClient);
 *   const rows = await repository.list({ period: "2026-10", type: "lembur_reguler", employee_category: "casual" });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { OvertimeEntryRow } from "../domain/attendance";
import type { OvertimeEntryRepository } from "../domain/overtime-entry-repository";

const BASE_PATH = "/api/overtime-entries";

export function createOvertimeEntryApiRepository(http: HttpClient): OvertimeEntryRepository {
  return {
    async list(query) {
      return (await http.get<OvertimeEntryRow[]>(withQuery(BASE_PATH, { ...query }))).data;
    },

    create(payload) {
      return http.post<OvertimeEntryRow>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<OvertimeEntryRow>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
