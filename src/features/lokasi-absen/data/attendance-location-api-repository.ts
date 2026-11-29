/**
 * ISI KONTRAK AttendanceLocationRepository lewat route handler /api/attendance-locations (mock atau Laravel).
 */
import { ApiError, withQuery, type HttpClient } from "@/lib/http-client";
import { toItems, type PagedResult } from "@/types/api/paged";

import type {
  AttendanceLocationResource,
  AttendanceLocationSummary,
} from "../domain/attendance-location";
import type { AttendanceLocationRepository } from "../domain/attendance-location-repository";

const BASE_PATH = "/api/attendance-locations";

export function createAttendanceLocationApiRepository(http: HttpClient): AttendanceLocationRepository {
  return {
    async list() {
      // Lokasi jumlahnya puluhan, jadi diambil sekaligus (tabel + peta disaring di browser).
      const response = await http.get<AttendanceLocationResource[] | PagedResult<AttendanceLocationResource>>(
        withQuery(BASE_PATH, { per_page: "all" }),
      );
      return toItems(response.data);
    },

    async get(id) {
      try {
        return (await http.get<AttendanceLocationResource>(`${BASE_PATH}/${id}`)).data;
      } catch (error) {
        // Backend lama belum punya GET /attendance-locations/{id} (405): ambil dari daftar (tanpa `recent_events`).
        // Hapus cadangan ini setelah backend mengikuti prompt desain v2 Bagian G.
        if (!(error instanceof ApiError) || error.status !== 405) throw error;
        const found = (await this.list()).find((location) => location.id === id);
        if (!found) throw new ApiError(404, "Lokasi absen tidak ditemukan.");
        return found;
      }
    },

    async summary() {
      return (await http.get<AttendanceLocationSummary>(`${BASE_PATH}/summary`)).data;
    },

    create(payload) {
      return http.post<AttendanceLocationResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<AttendanceLocationResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
