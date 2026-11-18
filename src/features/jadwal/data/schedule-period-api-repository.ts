/**
 * ISI KONTRAK SchedulePeriodRepository: mengambil & mengirim data periode jadwal lewat
 * route handler /api/schedule-periods (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat jadwal.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createSchedulePeriodApiRepository(httpClient);
 *   const periods = await repository.list({ group_id: "regu-1", month: "2026-09" });
 *   await repository.publish(periodId);
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { RegeneratePreviewResource, SchedulePeriodDetailResource, SchedulePeriodResource } from "../domain/schedule";
import type { SchedulePeriodRepository } from "../domain/schedule-period-repository";

const BASE_PATH = "/api/schedule-periods";

export function createSchedulePeriodApiRepository(http: HttpClient): SchedulePeriodRepository {
  return {
    async list(params = {}) {
      const path = withQuery(BASE_PATH, { group_id: params.group_id, month: params.month });
      return (await http.get<SchedulePeriodResource[]>(path)).data;
    },

    async get(id) {
      return (await http.get<SchedulePeriodDetailResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<SchedulePeriodDetailResource>(BASE_PATH, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },

    publish(id) {
      return http.post<SchedulePeriodDetailResource>(`${BASE_PATH}/${id}/publish`, {});
    },

    lock(id) {
      return http.post<SchedulePeriodDetailResource>(`${BASE_PATH}/${id}/lock`, {});
    },

    async previewRegenerate(id, payload) {
      return (await http.post<RegeneratePreviewResource>(`${BASE_PATH}/${id}/regenerate/preview`, payload)).data;
    },

    regenerate(id, payload) {
      return http.post<null>(`${BASE_PATH}/${id}/regenerate`, payload);
    },
  };
}
