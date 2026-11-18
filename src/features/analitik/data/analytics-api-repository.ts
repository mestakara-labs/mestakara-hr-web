/**
 * ISI KONTRAK AnalyticsRepository: mengambil & mengekspor data analitik lewat
 * route handler /api/analytics (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat analitik.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createAnalyticsApiRepository(httpClient);
 *   const result = await repository.get(toAnalyticsQuery(state));
 */
import type { HttpClient } from "@/lib/http-client";

import type { AnalyticsResource } from "../domain/analytics";
import type { AnalyticsRepository } from "../domain/analytics-repository";

const BASE_PATH = "/api/analytics";

export function createAnalyticsApiRepository(http: HttpClient): AnalyticsRepository {
  return {
    async get(query) {
      return (await http.get<AnalyticsResource>(`${BASE_PATH}?${query}`)).data;
    },

    exportExcel(query, fallbackFileName) {
      return http.download(`${BASE_PATH}/export?${query}`, fallbackFileName);
    },
  };
}
