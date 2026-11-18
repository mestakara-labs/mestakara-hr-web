/**
 * ISI KONTRAK DwOvertimeTargetRepository: mengambil ringkasan Target vs Upah Lembur DW lewat
 * route handler /api/dw-overtime-targets (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat unggah-absensi.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createDwOvertimeTargetApiRepository(httpClient);
 *   const rows = await repository.list({ period: "2026-10" });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { DwOvertimeTargetRow } from "../domain/dw-overtime";
import type { DwOvertimeTargetRepository } from "../domain/dw-overtime-target-repository";

const BASE_PATH = "/api/dw-overtime-targets";

export function createDwOvertimeTargetApiRepository(http: HttpClient): DwOvertimeTargetRepository {
  return {
    async list(query) {
      return (await http.get<DwOvertimeTargetRow[]>(withQuery(BASE_PATH, { ...query }))).data;
    },
  };
}
