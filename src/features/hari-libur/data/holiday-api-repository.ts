/**
 * ISI KONTRAK HolidayRepository: mengambil & mengirim data hari libur lewat
 * route handler /api/holidays (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat hari-libur.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createHolidayApiRepository(httpClient);
 *   const holidays = await repository.list();
 */
import type { HttpClient } from "@/lib/http-client";

import type { HolidayResource } from "../domain/holiday";
import type { HolidayRepository } from "../domain/holiday-repository";

const BASE_PATH = "/api/holidays";

export function createHolidayApiRepository(http: HttpClient): HolidayRepository {
  return {
    async list() {
      return (await http.get<HolidayResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<HolidayResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<HolidayResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<HolidayResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
