/**
 * ISI KONTRAK AssignmentRepository: mengambil data penugasan jabatan & mengubah atasan lewat
 * route handler /api/position-assignments (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat jabatan-karyawan.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createAssignmentApiRepository(httpClient);
 *   const assignments = await repository.list();
 *   const history = await repository.list({ employee_id: "12" });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { AssignmentResource } from "../domain/assignment";
import type { AssignmentRepository } from "../domain/assignment-repository";
import type { SupervisorChangeResource } from "../domain/supervisor-change";

const BASE_PATH = "/api/position-assignments";

export function createAssignmentApiRepository(http: HttpClient): AssignmentRepository {
  return {
    async list(params = {}) {
      return (await http.get<AssignmentResource[]>(withQuery(BASE_PATH, { ...params }))).data;
    },

    async get(id) {
      return (await http.get<AssignmentResource>(`${BASE_PATH}/${id}`)).data;
    },

    changeSupervisors(payload) {
      return http.post<AssignmentResource[] | null>(`${BASE_PATH}/supervisors`, payload);
    },

    async listSupervisorHistory(assignmentId) {
      return (await http.get<SupervisorChangeResource[]>(`${BASE_PATH}/${assignmentId}/supervisor-history`)).data;
    },

    decreeFileUrl(assignmentId) {
      return `${BASE_PATH}/${assignmentId}/decree-file`;
    },
  };
}
