/**
 * ISI KONTRAK ShiftRepository: mengambil & mengirim data shift lewat
 * route handler /api/shifts (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat shift.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createShiftApiRepository(httpClient);
 *   const shifts = await repository.list();
 */
import type { HttpClient } from "@/lib/http-client";

import type { ShiftResource } from "../domain/shift";
import type { ShiftRepository } from "../domain/shift-repository";

const BASE_PATH = "/api/shifts";

export function createShiftApiRepository(http: HttpClient): ShiftRepository {
  return {
    async list() {
      return (await http.get<ShiftResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<ShiftResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<ShiftResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<ShiftResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
