/**
 * ISI KONTRAK DivisionRepository: mengambil & mengirim data bidang lewat
 * route handler /api/divisions (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat bidang.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createDivisionApiRepository(httpClient);
 *   const divisions = await repository.list();
 */
import type { HttpClient } from "@/lib/http-client";

import type { DivisionResource } from "../domain/division";
import type { DivisionRepository } from "../domain/division-repository";

const BASE_PATH = "/api/divisions";

export function createDivisionApiRepository(http: HttpClient): DivisionRepository {
  return {
    async list() {
      return (await http.get<DivisionResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<DivisionResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<DivisionResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<DivisionResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
