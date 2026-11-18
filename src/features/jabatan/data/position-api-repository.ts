/**
 * ISI KONTRAK PositionRepository: mengambil & mengirim data jabatan lewat
 * route handler /api/positions (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat jabatan.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createPositionApiRepository(httpClient);
 *   const positions = await repository.list();
 */
import type { HttpClient } from "@/lib/http-client";

import type { PositionResource } from "../domain/position";
import type { PositionRepository } from "../domain/position-repository";

const BASE_PATH = "/api/positions";

export function createPositionApiRepository(http: HttpClient): PositionRepository {
  return {
    async list() {
      return (await http.get<PositionResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<PositionResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<PositionResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<PositionResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
