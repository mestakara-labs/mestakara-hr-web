/**
 * ISI KONTRAK DwOvertimeRecommendationRepository: menghitung & menyimpan rekomendasi lembur DW lewat
 * route handler /api/dw-overtime-recommendations/... (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat unggah-absensi.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createDwOvertimeRecommendationApiRepository(httpClient);
 *   const preview = await repository.preview({ period: "2026-10", employee_ids: [] });
 */
import type { HttpClient } from "@/lib/http-client";

import type { DwRecommendationPreview, DwRecommendationSaveResult } from "../domain/dw-overtime";
import type { DwOvertimeRecommendationRepository } from "../domain/dw-overtime-recommendation-repository";

const BASE_PATH = "/api/dw-overtime-recommendations";

export function createDwOvertimeRecommendationApiRepository(http: HttpClient): DwOvertimeRecommendationRepository {
  return {
    async preview(payload) {
      return (await http.post<DwRecommendationPreview>(`${BASE_PATH}/preview`, payload)).data;
    },

    create(payload) {
      return http.post<DwRecommendationSaveResult>(BASE_PATH, payload);
    },
  };
}
