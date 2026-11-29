/**
 * ISI KONTRAK OvertimeRecapRepository lewat route handler /api/overtime-recap (mock atau Laravel).
 * Daftar dikirim sebagai `key[]=a&key[]=b` (lib/query-string.ts).
 */
import { toEmployeeIdentity, type RawEmployeeIdentity } from "@/lib/employee-identity";
import type { HttpClient } from "@/lib/http-client";
import { withListQuery, type ListQueryParams } from "@/lib/query-string";

import type { OvertimeRecapEmployee, OvertimeRecapItem, OvertimeRecapPage, OvertimeRecapQuery, OvertimeRecapSummary } from "../domain/overtime-recap";
import type { OvertimeRecapRepository } from "../domain/overtime-recap-repository";

const BASE_PATH = "/api/overtime-recap";

/**
 * Nama parameter server (Bagian D + Tambahan D). Filter halaman Status Karyawan dan saringan kolom Status Karyawan
 * memakai nama yang sama (`employment_status`), jadi yang dikirim: pilihan filter halaman bila ada, selain itu
 * daftar dari saringan kolom (`employment_status[]`).
 */
function toParams(query: OvertimeRecapQuery): ListQueryParams {
  const { employment_statuses, employment_status, ...rest } = query;
  return { ...rest, employment_status: employment_status || employment_statuses };
}

function normalize(item: OvertimeRecapItem): OvertimeRecapItem {
  return { ...item, employee: toEmployeeIdentity(item.employee as unknown as RawEmployeeIdentity), payroll_period: item.payroll_period ?? null };
}

export function createOvertimeRecapApiRepository(http: HttpClient): OvertimeRecapRepository {
  return {
    async list(query) {
      const page = (await http.get<OvertimeRecapPage>(withListQuery(BASE_PATH, toParams(query)))).data;
      return { ...page, items: page.items.map(normalize) };
    },

    async summary(filter) {
      return (await http.get<OvertimeRecapSummary>(withListQuery(`${BASE_PATH}/summary`, { ...filter }))).data;
    },

    async employee(employeeId, dateFrom, dateTo) {
      const data = (await http.get<OvertimeRecapEmployee>(withListQuery(`${BASE_PATH}/${encodeURIComponent(employeeId)}`, { date_from: dateFrom, date_to: dateTo }))).data;
      return { ...data, employee: { ...toEmployeeIdentity(data.employee as unknown as RawEmployeeIdentity), supervisor_name: data.employee.supervisor_name ?? null } };
    },

    exportRecap(query, options, fallbackFileName) {
      const params = { ...toParams(query), page: undefined, per_page: undefined, format: options.format, layout: options.layout, include_summary: options.include_summary ? 1 : undefined };
      return http.download(withListQuery(`${BASE_PATH}/export`, params), fallbackFileName);
    },

    exportEmployee(employeeId, dateFrom, dateTo, format, fallbackFileName) {
      const path = withListQuery(`${BASE_PATH}/${encodeURIComponent(employeeId)}/export`, { date_from: dateFrom, date_to: dateTo, format });
      return http.download(path, fallbackFileName);
    },
  };
}
