/**
 * ISI KONTRAK MappingRepository: lewat route handler /api/machine-id-mappings.
 *
 *   const mappings = createMappingApiRepository(httpClient);
 *   const { items, counts } = await mappings.list({ filter: "manual" });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { EmployeeSuggestion } from "../domain/fingerprint-conversion";
import type { MachineIdMapping, MappingHistory, MappingList } from "../domain/machine-id-mapping";
import type { MappingRepository } from "../domain/mapping-repository";

const BASE_PATH = "/api/machine-id-mappings";

export function createMappingApiRepository(http: HttpClient): MappingRepository {
  return {
    async list(query) {
      return (await http.get<MappingList>(withQuery(BASE_PATH, { ...query }))).data;
    },

    saveMany(payload) {
      return http.post<MachineIdMapping[]>(`${BASE_PATH}/bulk`, payload);
    },

    update(id, payload) {
      return http.put<MachineIdMapping>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },

    async history(id) {
      return (await http.get<MappingHistory>(`${BASE_PATH}/${id}/history`)).data;
    },

    async employeeOptions(machineName, search) {
      const path = withQuery(`${BASE_PATH}/employee-options`, { machine_name: machineName, search });
      return (await http.get<EmployeeSuggestion[]>(path)).data;
    },
  };
}
