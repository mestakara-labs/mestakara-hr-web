/**
 * ISI KONTRAK WorkPatternRepository: mengambil & mengirim data pola kerja lewat
 * route handler /api/work-patterns (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat pola-kerja.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createWorkPatternApiRepository(httpClient);
 *   const patterns = await repository.list();
 */
import type { HttpClient } from "@/lib/http-client";

import type { WorkPatternResource } from "../domain/work-pattern";
import type { WorkPatternRepository } from "../domain/work-pattern-repository";

const BASE_PATH = "/api/work-patterns";

export function createWorkPatternApiRepository(http: HttpClient): WorkPatternRepository {
  return {
    async list() {
      return (await http.get<WorkPatternResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<WorkPatternResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<WorkPatternResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<WorkPatternResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
