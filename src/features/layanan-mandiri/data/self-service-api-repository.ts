/**
 * ISI KONTRAK SelfServiceRepository lewat route handler /api/leave-types, /api/request-settings,
 * /api/leave-recap, dan /api/payslips (mock atau Laravel).
 */
import { withQuery, type HttpClient } from "@/lib/http-client";
import { toEmployeeIdentity, type RawEmployeeIdentity } from "@/lib/employee-identity";
import { toItems, type PagedResult } from "@/types/api/paged";

import type {
  LeaveRecapRow,
  LeaveTypeResource,
  PayslipPreview,
  PayslipRow,
  PayslipSummary,
  SelfServiceSettings,
} from "../domain/self-service";
import type { SelfServiceRepository } from "../domain/self-service-repository";

export function createSelfServiceApiRepository(http: HttpClient): SelfServiceRepository {
  return {
    async listLeaveTypes() {
      return (await http.get<LeaveTypeResource[]>("/api/leave-types")).data;
    },
    createLeaveType(payload) {
      return http.post<LeaveTypeResource>("/api/leave-types", payload);
    },
    updateLeaveType(id, payload) {
      return http.put<LeaveTypeResource>(`/api/leave-types/${id}`, payload);
    },
    removeLeaveType(id) {
      return http.delete<null>(`/api/leave-types/${id}`);
    },

    async getSettings() {
      return (await http.get<SelfServiceSettings>("/api/request-settings")).data;
    },
    updateSettings(settings) {
      return http.put<SelfServiceSettings>("/api/request-settings", settings);
    },

    async leaveRecap(year) {
      const response = await http.get<LeaveRecapRow[] | PagedResult<LeaveRecapRow>>(withQuery("/api/leave-recap", { year, per_page: "all" }));
      return toItems(response.data);
    },

    async listPayslips(period) {
      const response = await http.get<PayslipRow[] | PagedResult<PayslipRow>>(withQuery("/api/payslips", { period, per_page: "all" }));
      // Bentuk lama `employee` (tanpa NIK, subunit, dsb.) ditambal ke bentuk desain v2.
      return toItems(response.data).map((row) => ({ ...row, employee: toEmployeeIdentity(row.employee as unknown as RawEmployeeIdentity) }));
    },
    async payslipSummary(period) {
      return (await http.get<PayslipSummary>(withQuery("/api/payslips/summary", { period }))).data;
    },
    async payslipPreview(period, employeeId) {
      return (await http.get<PayslipPreview>(`/api/payslips/${period}/${employeeId}`)).data;
    },
    notifyPayslips(period, employeeIds) {
      return http.post<{ notified: number }>(`/api/payslips/${period}/notify`, employeeIds?.length ? { employee_ids: employeeIds } : undefined);
    },
    downloadPayslipPdf(period, employeeId, fallbackFileName) {
      return http.download(`/api/payslips/${period}/${employeeId}/pdf`, fallbackFileName);
    },
    publishPayslips(period) {
      return http.post<unknown>(`/api/payslips/${period}/publish`);
    },
  };
}
