/**
 * ISI KONTRAK PlacementObjectRepository: mengambil & mengirim data objek penempatan lewat
 * route handler /api/placement-objects (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat objek-penempatan.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createPlacementObjectApiRepository(httpClient);
 *   const placementObjects = await repository.list();
 */
import type { HttpClient } from "@/lib/http-client";

import type { PlacementObjectResource } from "../domain/placement-object";
import type { PlacementObjectRepository } from "../domain/placement-object-repository";

const BASE_PATH = "/api/placement-objects";

export function createPlacementObjectApiRepository(http: HttpClient): PlacementObjectRepository {
  return {
    async list() {
      return (await http.get<PlacementObjectResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<PlacementObjectResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<PlacementObjectResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<PlacementObjectResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
