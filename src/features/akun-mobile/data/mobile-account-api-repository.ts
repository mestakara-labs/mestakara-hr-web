/**
 * ISI KONTRAK MobileAccountRepository lewat route handler /api/mobile-accounts (mock atau Laravel).
 */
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

export function createMobileAccountApiRepository(http: HttpClient): MobileAccountRepository {
  return {
    async list() {
      // ±600 karyawan: diambil sekaligus, cari & saring di browser.
      const response = await http.get<MobileAccountRow[] | PagedResult<MobileAccountRow>>(
        withQuery(BASE_PATH, { per_page: "all" }),
      );
      return toItems(response.data);
    },

    async summary() {
      return (await http.get<MobileAccountSummary>(`${BASE_PATH}/summary`)).data;
    },

    async get(userId) {
      return (await http.get<MobileAccountDetail>(`${BASE_PATH}/${userId}`)).data;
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
      return http.post<unknown>(`/api/users/${userId}/${active ? "activate" : "deactivate"}`);
    },
  };
}
