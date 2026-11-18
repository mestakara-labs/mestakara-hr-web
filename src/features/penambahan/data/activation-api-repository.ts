/**
 * ISI KONTRAK ActivationRepository: mengambil & mengirim data usulan penambahan lewat
 * route handler /api/employee-activations (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat penambahan.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createActivationApiRepository(httpClient);
 *   const activations = await repository.list();
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { ActivationRepository } from "../domain/activation-repository";
import type { ActivationResource } from "../domain/employee-activation";

const BASE_PATH = "/api/employee-activations";

export function createActivationApiRepository(http: HttpClient): ActivationRepository {
  return {
    async list() {
      return (await http.get<ActivationResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<ActivationResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(form) {
      return http.postForm<ActivationResource>(BASE_PATH, form);
    },

    update(id, form) {
      return http.putForm<ActivationResource>(`${BASE_PATH}/${id}`, form);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },

    cancel(id, reason) {
      return http.post<ActivationResource>(`${BASE_PATH}/${id}/cancel`, { reason });
    },

    uploadDocument(id, form) {
      return http.postForm<ActivationResource>(`${BASE_PATH}/${id}/documents`, form);
    },

    fileUrl(id, params = {}) {
      return withQuery(`${BASE_PATH}/${id}/files`, { item: params.item });
    },
  };
}
