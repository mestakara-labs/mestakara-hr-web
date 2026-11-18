/**
 * ISI KONTRAK SelfServiceRequestRepository lewat route handler /api/self-service-requests (mock atau Laravel).
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type {
  SelfServiceRequestDetail,
  SelfServiceRequestPage,
  SelfServiceRequestSummary,
} from "../domain/self-service-request";
import type { SelfServiceRequestRepository } from "../domain/self-service-request-repository";

const BASE_PATH = "/api/self-service-requests";

export function createSelfServiceRequestApiRepository(http: HttpClient): SelfServiceRequestRepository {
  return {
    async list(query) {
      return (await http.get<SelfServiceRequestPage>(withQuery(BASE_PATH, { ...query }))).data;
    },

    async summary(period) {
      return (await http.get<SelfServiceRequestSummary>(withQuery(`${BASE_PATH}/summary`, { period }))).data;
    },

    async get(id) {
      return (await http.get<SelfServiceRequestDetail>(`${BASE_PATH}/${id}`)).data;
    },

    verify(id, note) {
      return http.post<SelfServiceRequestDetail>(`${BASE_PATH}/${id}/verify`, { note });
    },

    verifyBulk(ids) {
      return http.post<{ verified: string[]; failed: { id: string; message: string }[] }>(`${BASE_PATH}/verify-bulk`, { ids });
    },

    reject(id, payload) {
      return http.post<SelfServiceRequestDetail>(`${BASE_PATH}/${id}/reject`, payload);
    },
  };
}
