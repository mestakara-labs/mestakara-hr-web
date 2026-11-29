/**
 * ISI KONTRAK TransferRepository: mengambil & mengirim data usulan mutasi lewat
 * route handler /api/employee-transfers (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat mutasi.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createTransferApiRepository(httpClient);
 *   const transfers = await repository.list();
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { TransferPreviewResource, TransferResource } from "../domain/transfer";
import type { TransferRepository } from "../domain/transfer-repository";

const BASE_PATH = "/api/employee-transfers";

export function createTransferApiRepository(http: HttpClient): TransferRepository {
  return {
    async list() {
      return (await http.get<TransferResource[]>(BASE_PATH)).data;
    },

    async get(id) {
      return (await http.get<TransferResource>(`${BASE_PATH}/${id}`)).data;
    },

    create(form) {
      return http.postForm<TransferResource>(BASE_PATH, form);
    },

    update(id, form) {
      return http.putForm<TransferResource>(`${BASE_PATH}/${id}`, form);
    },

    remove(id) {
      return http.delete<null>(`${BASE_PATH}/${id}`);
    },

    cancel(id, reason) {
      return http.post<TransferResource>(`${BASE_PATH}/${id}/cancel`, { reason });
    },

    activate(id, form) {
      return http.postForm<TransferResource>(`${BASE_PATH}/${id}/activate`, form);
    },

    uploadExcerpt(id, itemId, form) {
      return http.postForm<TransferResource>(`${BASE_PATH}/${id}/items/${itemId}/excerpt`, form);
    },

    uploadBasisDocument(id, form) {
      return http.postForm<TransferResource>(`${BASE_PATH}/${id}/basis-document`, form);
    },

    async preview(payload) {
      return (await http.post<TransferPreviewResource>(`${BASE_PATH}/preview`, payload)).data;
    },

    documentUrl(id, params) {
      // Urutan type -> item -> format sama dengan alamat lama.
      return withQuery(`${BASE_PATH}/${id}/documents`, {
        type: params.type,
        item: params.item,
        format: params.format,
      });
    },
  };
}
