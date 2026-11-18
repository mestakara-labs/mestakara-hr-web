/**
 * ISI KONTRAK SubUnitRepository: mengambil & mengirim data sub unit lewat
 * route handler /api/sub-units (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat sub-unit.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createSubUnitApiRepository(httpClient);
 *   const subUnits = await repository.list();
 */
import type { HttpClient } from "@/lib/http-client";

import type { SubUnitResource } from "../domain/sub-unit";
import type { SubUnitRepository } from "../domain/sub-unit-repository";

const BASE_PATH = "/api/sub-units";

export function createSubUnitApiRepository(http: HttpClient): SubUnitRepository {
  return {
    async list() {
      return (await http.get<SubUnitResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<SubUnitResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<SubUnitResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<SubUnitResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
