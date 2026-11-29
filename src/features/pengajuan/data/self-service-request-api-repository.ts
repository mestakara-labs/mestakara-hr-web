/**
 * ISI KONTRAK SelfServiceRequestRepository lewat route handler /api/leave-requests (mock atau Laravel).
 * Daftar dikirim sebagai `key[]=a&key[]=b` (lib/query-string.ts).
 */
import type { HttpClient } from "@/lib/http-client";
import { toEmployeeIdentity, type RawEmployeeIdentity } from "@/lib/employee-identity";
import { withListQuery, type ListQueryParams } from "@/lib/query-string";

import type {
  SelfServiceRequest,
  SelfServiceRequestDetail,
  SelfServiceRequestPage,
  SelfServiceRequestQuery,
  SelfServiceRequestSummary,
  VerifyBulkResult,
} from "../domain/self-service-request";
import type { SelfServiceRequestRepository } from "../domain/self-service-request-repository";

const BASE_PATH = "/api/leave-requests";

/** Nama parameter server (Bagian B + Tambahan B prompt backend). */
function toParams(query: SelfServiceRequestQuery): ListQueryParams {
  return { ...query };
}

/** Field Tambahan B yang belum dikirim backend -> null; employee bentuk lama -> bentuk A. */
function normalize<T extends SelfServiceRequest>(item: T): T {
  return {
    ...item,
    employee: toEmployeeIdentity(item.employee as unknown as RawEmployeeIdentity),
    submitted_at: item.submitted_at ?? null,
    duration: item.duration ?? null,
  };
}

export function createSelfServiceRequestApiRepository(http: HttpClient): SelfServiceRequestRepository {
  return {
    async list(query) {
      const page = (await http.get<SelfServiceRequestPage>(withListQuery(BASE_PATH, toParams(query)))).data;
      return { ...page, items: page.items.map(normalize) };
    },

    async summary(filter) {
      return (await http.get<SelfServiceRequestSummary>(withListQuery(`${BASE_PATH}/summary`, { ...filter }))).data;
    },

    async get(id) {
      return normalize((await http.get<SelfServiceRequestDetail>(`${BASE_PATH}/${id}`)).data);
    },

    verify(id, note) {
      return http.post<SelfServiceRequestDetail>(`${BASE_PATH}/${id}/verify`, { note });
    },

    async verifyBulk(ids, note) {
      const data = (await http.post<Partial<VerifyBulkResult> & { verified?: string[] }>(`${BASE_PATH}/verify-bulk`, { ids, note })).data;
      return {
        approved: data.approved ?? (data.verified ?? []).map((id) => ({ id })),
        failed: data.failed ?? [],
      };
    },

    reject(id, payload) {
      return http.post<SelfServiceRequestDetail>(`${BASE_PATH}/${id}/reject`, payload);
    },

    exportExcel(query, fallbackFileName) {
      const params = { ...toParams(query), page: undefined, per_page: undefined };
      return http.download(withListQuery(`${BASE_PATH}/export`, params), fallbackFileName);
    },
  };
}
