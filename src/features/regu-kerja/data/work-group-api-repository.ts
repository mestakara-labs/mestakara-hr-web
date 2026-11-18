/**
 * ISI KONTRAK WorkGroupRepository: mengambil & mengirim data regu kerja lewat
 * route handler /api/work-groups (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat regu-kerja.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createWorkGroupApiRepository(httpClient);
 *   const groups = await repository.list();
 *   const projection = await repository.getProjection(groupId, { from: "2026-09-01", to: "2026-09-30" });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type {
  GroupMemberResource,
  ProjectionResource,
  WorkGroupMobileStats,
  WorkGroupResource,
} from "../domain/work-group";
import type { WorkGroupRepository } from "../domain/work-group-repository";

const BASE_PATH = "/api/work-groups";

export function createWorkGroupApiRepository(http: HttpClient): WorkGroupRepository {
  return {
    async list() {
      return (await http.get<WorkGroupResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<WorkGroupResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(payload) {
      return http.post<WorkGroupResource>(BASE_PATH, payload);
    },

    update(id, payload) {
      return http.put<WorkGroupResource>(`${BASE_PATH}/${id}`, payload);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },

    async listMembers(groupId) {
      return (await http.get<GroupMemberResource[]>(`${BASE_PATH}/${groupId}/members`)).data;
    },

    endMember(groupId, memberId, payload) {
      return http.put<WorkGroupResource>(`${BASE_PATH}/${groupId}/members/${memberId}`, payload);
    },

    async getProjection(groupId, params) {
      const path = withQuery(`${BASE_PATH}/${groupId}/projection`, { from: params.from, to: params.to });
      return (await http.get<ProjectionResource>(path)).data;
    },

    async getMobileStats(groupId, month) {
      return (await http.get<WorkGroupMobileStats>(withQuery(`${BASE_PATH}/${groupId}/mobile-stats`, { month }))).data;
    },
  };
}
