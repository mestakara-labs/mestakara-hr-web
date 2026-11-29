/**
 * ISI KONTRAK MobileAccountRepository lewat route handler /api/mobile-accounts (mock atau Laravel).
 */
import { toEmployeeIdentity, type RawEmployeeIdentity } from "@/lib/employee-identity";
import { withQuery, type HttpClient } from "@/lib/http-client";
import { toItems, type PagedResult } from "@/types/api/paged";

import type {
  BulkCreateResult,
  DeviceActionResult,
  MobileAccountDetail,
  MobileAccountRow,
  MobileAccountSummary,
} from "../domain/mobile-account";
import type { MobileAccountRepository } from "../domain/mobile-account-repository";

const BASE_PATH = "/api/mobile-accounts";

/** Baris / detail dari server: `employee` boleh masih bentuk lama (lihat lib/employee-identity.ts). */
type Raw<T extends { employee: unknown }> = Omit<T, "employee"> & { employee: RawEmployeeIdentity };

/** Samakan `employee` ke bentuk EmployeeIdentity. */
function normalize<T extends { employee: unknown }>(raw: Raw<T>): T {
  return { ...raw, employee: toEmployeeIdentity(raw.employee) } as unknown as T;
}

export function createMobileAccountApiRepository(http: HttpClient): MobileAccountRepository {
  return {
    async list() {
      // ±600 karyawan: diambil sekaligus, cari & saring di browser.
      const response = await http.get<Raw<MobileAccountRow>[] | PagedResult<Raw<MobileAccountRow>>>(
        withQuery(BASE_PATH, { per_page: "all" }),
      );
      return toItems(response.data).map((row) => normalize<MobileAccountRow>(row));
    },

    async summary() {
      return (await http.get<MobileAccountSummary>(`${BASE_PATH}/summary`)).data;
    },

    exportExcel(fallbackFileName) {
      return http.download(`${BASE_PATH}/export`, fallbackFileName);
    },

    async get(userId) {
      return normalize<MobileAccountDetail>((await http.get<Raw<MobileAccountDetail>>(`${BASE_PATH}/${userId}`)).data);
    },

    create(payload) {
      return http.post<MobileAccountRow>(BASE_PATH, payload);
    },

    createBulk(employeeIds) {
      return http.post<BulkCreateResult>(`${BASE_PATH}/bulk`, { employee_ids: employeeIds });
    },

    updateUsername(userId, username) {
      return http.put<MobileAccountRow>(`${BASE_PATH}/${userId}`, { username });
    },

    resetPassword(userId, password) {
      return http.post<DeviceActionResult>(`${BASE_PATH}/${userId}/reset-password`, { password });
    },

    unbindDevice(userId, reason, reasonText) {
      return http.post<DeviceActionResult>(`${BASE_PATH}/${userId}/unbind-device`, { reason, reason_text: reasonText || null });
    },

    revokeTokens(userId) {
      return http.post<null>(`${BASE_PATH}/${userId}/revoke-tokens`);
    },

    setActive(userId, active) {
      return http.post<unknown>(`/api/admin-accounts/${userId}/${active ? "activate" : "deactivate"}`);
    },
  };
}
