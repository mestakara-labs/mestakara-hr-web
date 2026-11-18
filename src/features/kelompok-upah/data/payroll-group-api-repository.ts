/**
 * ISI KONTRAK PayrollGroupRepository: mengambil & mengirim data kelompok upah lewat
 * route handler /api/payroll-groups (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat kelompok-upah.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createPayrollGroupApiRepository(httpClient);
 *   const items = await repository.list();
 */
import type { HttpClient } from "@/lib/http-client";

import type { PayrollGroupResource } from "../domain/payroll-group";
import type { PayrollGroupRepository } from "../domain/payroll-group-repository";

const BASE_PATH = "/api/payroll-groups";

export function createPayrollGroupApiRepository(http: HttpClient): PayrollGroupRepository {
  return {
    async list() {
      return (await http.get<PayrollGroupResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<PayrollGroupResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<PayrollGroupResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<PayrollGroupResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },
  };
}
