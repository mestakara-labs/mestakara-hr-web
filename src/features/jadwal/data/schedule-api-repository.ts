/**
 * ISI KONTRAK ScheduleRepository: mengubah satu sel jadwal dan membaca riwayatnya lewat
 * route handler /api/schedules (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat jadwal.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createScheduleApiRepository(httpClient);
 *   const changes = await repository.listChanges(entryId);
 */
import type { HttpClient } from "@/lib/http-client";

import type { ScheduleChangeResource, ScheduleEntryResource } from "../domain/schedule";
import type { ScheduleRepository } from "../domain/schedule-repository";

const BASE_PATH = "/api/schedules";

export function createScheduleApiRepository(http: HttpClient): ScheduleRepository {
  return {
    update(id, payload) {
      return http.put<ScheduleEntryResource>(`${BASE_PATH}/${id}`, payload);
    },

    async listChanges(id) {
      return (await http.get<ScheduleChangeResource[]>(`${BASE_PATH}/${id}/changes`)).data;
    },
  };
}
