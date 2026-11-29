/**
 * ISI KONTRAK PayrollHistoryRepository lewat route handler /api/employees/{id}/payroll-history* (Laravel; tanpa mock).
 */
import { toEmployeeIdentity, type RawEmployeeIdentity } from "@/lib/employee-identity";
import { ApiError, type HttpClient } from "@/lib/http-client";
import { withListQuery } from "@/lib/query-string";

import type { PayrollHistory, PayrollPeriodDetail, PayrollTrend } from "../domain/payroll-history";
import type { PayrollHistoryRepository } from "../domain/payroll-history-repository";

const basePath = (employeeId: string) => `/api/employees/${encodeURIComponent(employeeId)}/payroll-history`;

export function createPayrollHistoryApiRepository(http: HttpClient): PayrollHistoryRepository {
  return {
    async history(employeeId, monthFrom, monthTo) {
      const data = (await http.get<PayrollHistory>(withListQuery(basePath(employeeId), { month_from: monthFrom, month_to: monthTo }))).data;
      return { ...data, employee: { ...data.employee, ...toEmployeeIdentity(data.employee as unknown as RawEmployeeIdentity) } };
    },

    async trend(employeeId, year) {
      return (await http.get<PayrollTrend>(withListQuery(`${basePath(employeeId)}/trend`, { year }))).data;
    },

    async period(employeeId, period) {
      try {
        return (await http.get<PayrollPeriodDetail>(`${basePath(employeeId)}/${period}`)).data;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },

    exportExcel(employeeId, monthFrom, monthTo, fallbackFileName) {
      return http.download(withListQuery(`${basePath(employeeId)}/export`, { month_from: monthFrom, month_to: monthTo, format: "xlsx" }), fallbackFileName);
    },
  };
}
