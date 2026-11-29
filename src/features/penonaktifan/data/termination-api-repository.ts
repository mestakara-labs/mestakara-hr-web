/**
 * ISI KONTRAK TerminationRepository: mengambil & mengirim data usulan penonaktifan lewat
 * route handler /api/employee-deactivations (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat penonaktifan.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createTerminationApiRepository(httpClient);
 *   const terminations = await repository.list();
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { TerminationPreviewResource, TerminationResource } from "../domain/employee-termination";
import type { TerminationRepository } from "../domain/termination-repository";

const BASE_PATH = "/api/employee-deactivations";

export function createTerminationApiRepository(http: HttpClient): TerminationRepository {
  return {
    async list() {
      return (await http.get<TerminationResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<TerminationResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(form) {
      return http.postForm<TerminationResource>(BASE_PATH, form);
    },

    update(id, form) {
      return http.putForm<TerminationResource>(`${BASE_PATH}/${id}`, form);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },

    cancel(id, reason) {
      return http.post<TerminationResource>(`${BASE_PATH}/${id}/cancel`, { reason });
    },

    uploadDocument(id, form) {
      return http.postForm<TerminationResource>(`${BASE_PATH}/${id}/documents`, form);
    },

    async preview(payload) {
      return (await http.post<TerminationPreviewResource>(`${BASE_PATH}/preview`, payload)).data;
    },

    fileUrl(id, params = {}) {
      return withQuery(`${BASE_PATH}/${id}/files`, { item: params.item });
    },
  };
}
