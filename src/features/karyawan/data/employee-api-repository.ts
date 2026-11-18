/**
 * ISI KONTRAK EmployeeRepository: mengambil & mengirim data karyawan lewat
 * route handler /api/employees (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat karyawan.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createEmployeeApiRepository(httpClient);
 *   const employees = await repository.list({ period: "2026-09" });
 */
import type { EmployeeStatusEvent } from "@/features/penambahan";
import type { BankAccountResource, EmployeeCostCenterResource } from "@/features/skema-upah";
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { EmployeeProfileResource } from "../domain/employee";
import type { EmployeeRepository } from "../domain/employee-repository";

const BASE_PATH = "/api/employees";

export function createEmployeeApiRepository(http: HttpClient): EmployeeRepository {
  return {
    async list(params = {}) {
      return (await http.get<EmployeeProfileResource[]>(withQuery(BASE_PATH, { period: params.period }))).data;
    },

    async get(id) {
      return (await http.get<EmployeeProfileResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(form) {
      return http.postForm<EmployeeProfileResource>(BASE_PATH, form);
    },

    update(id, form) {
      return http.putForm<EmployeeProfileResource>(`${BASE_PATH}/${id}`, form);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },

    exportExcel(params, fallbackFileName) {
      const path = withQuery(`${BASE_PATH}/export`, { period: params.period, active_status: params.active_status });
      return http.download(path, fallbackFileName);
    },

    async listStatusHistory(employeeId) {
      return (await http.get<EmployeeStatusEvent[]>(`${BASE_PATH}/${employeeId}/status-history`)).data;
    },

    async listBankAccounts(employeeId) {
      return (await http.get<BankAccountResource[]>(`${BASE_PATH}/${employeeId}/bank-accounts`)).data;
    },

    createBankAccount(employeeId, payload) {
      return http.post<BankAccountResource>(`${BASE_PATH}/${employeeId}/bank-accounts`, payload);
    },

    async listCostCenters(employeeId) {
      return (await http.get<EmployeeCostCenterResource[]>(`${BASE_PATH}/${employeeId}/cost-centers`)).data;
    },

    createCostCenter(employeeId, payload) {
      return http.post<EmployeeCostCenterResource>(`${BASE_PATH}/${employeeId}/cost-centers`, payload);
    },

    fileUrl(employeeId, params) {
      return withQuery(`${BASE_PATH}/${employeeId}/files`, { type: params.type, education: params.education });
    },
  };
}
