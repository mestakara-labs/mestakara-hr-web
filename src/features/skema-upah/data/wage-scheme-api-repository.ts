/**
 * ISI KONTRAK WageSchemeRepository: mengambil & mengirim data skema upah lewat
 * route handler /api/wage-schemes/... dan /api/employees/{id}/wage-schemes
 * (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat skema-upah.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createWageSchemeApiRepository(httpClient);
 *   const rows = await repository.list({ period: "2026-10" });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { WageEmployeeResource, WageImportPreview, WageSchemeResource } from "../domain/wage";
import type { WageSchemeRepository } from "../domain/wage-scheme-repository";

const BASE_PATH = "/api/wage-schemes";

/** Alamat riwayat skema satu karyawan. */
function employeeSchemesPath(employeeId: string): string {
  return `/api/employees/${employeeId}/wage-schemes`;
}

export function createWageSchemeApiRepository(http: HttpClient): WageSchemeRepository {
  return {
    async list(query) {
      return (await http.get<WageEmployeeResource[]>(withQuery(BASE_PATH, { ...query }))).data;
    },

    bulkUpdate(payload) {
      return http.post<unknown>(`${BASE_PATH}/bulk`, payload);
    },

    async previewImport(form) {
      return (await http.postForm<WageImportPreview>(`${BASE_PATH}/import/preview`, form)).data;
    },

    importExcel(form) {
      return http.postForm<unknown>(`${BASE_PATH}/import`, form);
    },

    downloadTemplate(query, fallbackFileName) {
      return http.download(withQuery(`${BASE_PATH}/template`, { ...query }), fallbackFileName);
    },

    async listHistory(employeeId) {
      return (await http.get<WageSchemeResource[]>(employeeSchemesPath(employeeId))).data;
    },

    createForEmployee(employeeId, payload) {
      return http.post<unknown>(employeeSchemesPath(employeeId), payload);
    },
  };
}
