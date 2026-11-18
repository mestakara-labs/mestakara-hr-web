/**
 * ISI KONTRAK PlacementCategoryRepository: mengambil & mengirim data kategori objek lewat
 * route handler /api/placement-categories (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat kategori-objek.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createPlacementCategoryApiRepository(httpClient);
 *   const categories = await repository.list();
 */
import type { HttpClient } from "@/lib/http-client";

import type { PlacementCategoryResource } from "../domain/placement-category";
import type { PlacementCategoryRepository } from "../domain/placement-category-repository";

const BASE_PATH = "/api/placement-categories";

export function createPlacementCategoryApiRepository(http: HttpClient): PlacementCategoryRepository {
  return {
    async list() {
      return (await http.get<PlacementCategoryResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<PlacementCategoryResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<PlacementCategoryResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<PlacementCategoryResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
