/**
 * ISI KONTRAK UserAccountRepository lewat route handler /api/admin-accounts (diteruskan ke mock atau Laravel).
 *
 *   const repository = createUserAccountApiRepository(httpClient);
 *   const accounts = await repository.list();
 */
import type { HttpClient } from "@/lib/http-client";

import type { AccountEmployeeOption, UserAccountResource } from "../domain/user-account";
import type { UserAccountRepository } from "../domain/user-account-repository";

const BASE_PATH = "/api/admin-accounts";

export function createUserAccountApiRepository(http: HttpClient): UserAccountRepository {
  return {
    async list() {
      return (await http.get<UserAccountResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<UserAccountResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<UserAccountResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<UserAccountResource>(`${BASE_PATH}/${id}`, payload);
    },

    setActive(id, active) {
      return http.post<UserAccountResource>(`${BASE_PATH}/${id}/${active ? "activate" : "deactivate"}`);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },

    async listEmployeeOptions() {
      return (await http.get<{ items: AccountEmployeeOption[] }>(`${BASE_PATH}/employee-options`)).data.items;
    },

    async getManagedEmployeeIds(id) {
      return (await http.get<{ employee_ids: string[] }>(`${BASE_PATH}/${id}/managed-employees`)).data.employee_ids;
    },

    setManagedEmployeeIds(id, employeeIds) {
      return http.put<UserAccountResource>(`${BASE_PATH}/${id}/managed-employees`, { employee_ids: employeeIds });
    },
  };
}
