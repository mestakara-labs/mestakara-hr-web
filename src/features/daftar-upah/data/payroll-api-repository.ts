/**
 * ISI KONTRAK PayrollRepository: mengambil & mengirim data Daftar Upah lewat
 * route handler /api/payroll/... (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat daftar-upah.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createPayrollApiRepository(httpClient);
 *   const payroll = await repository.get({ period: "2026-10", group_by: "payroll_group" });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { CopyDeductionsResult, PayrollResource } from "../domain/payroll";
import type { PayrollRepository } from "../domain/payroll-repository";

const BASE_PATH = "/api/payroll";

export function createPayrollApiRepository(http: HttpClient): PayrollRepository {
  return {
    async get(query) {
      return (await http.get<PayrollResource>(withQuery(BASE_PATH, { ...query }))).data;
    },

    updateDeductions(payload) {
      return http.put<unknown>(`${BASE_PATH}/deductions`, payload);
    },

    async previewCopyDeductions(period) {
      return (await http.post<CopyDeductionsResult>(`${BASE_PATH}/deductions/copy-previous`, { period, save: false })).data;
    },

    copyDeductions(period) {
      return http.post<CopyDeductionsResult>(`${BASE_PATH}/deductions/copy-previous`, { period, save: true });
    },

    lock(period) {
      return http.post<unknown>(`${BASE_PATH}/lock`, { period });
    },

    unlock(period, reason) {
      return http.post<unknown>(`${BASE_PATH}/unlock`, { period, reason });
    },

    exportFile(query, fallbackFileName) {
      return http.download(`${BASE_PATH}/export?${query}`, fallbackFileName);
    },
  };
}
