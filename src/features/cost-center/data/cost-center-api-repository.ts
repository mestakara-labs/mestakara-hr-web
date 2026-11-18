/**
 * ISI KONTRAK CostCenterRepository: mengambil & mengirim data cost center lewat
 * route handler /api/cost-centers (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat cost-center.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createCostCenterApiRepository(httpClient);
 *   const items = await repository.list();
 */
import type { HttpClient } from "@/lib/http-client";

import type { CostCenterResource } from "../domain/cost-center";
import type { CostCenterRepository } from "../domain/cost-center-repository";

const BASE_PATH = "/api/cost-centers";

export function createCostCenterApiRepository(http: HttpClient): CostCenterRepository {
  return {
    async list() {
      return (await http.get<CostCenterResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<CostCenterResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<CostCenterResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<CostCenterResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
