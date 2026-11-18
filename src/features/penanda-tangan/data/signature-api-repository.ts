/**
 * ISI KONTRAK SignatureRepository: mengambil & menyimpan penanda tangan lewat
 * route handler /api/signature-settings/... (yang meneruskannya ke mock atau Laravel).
 *
 *   Umum      -> /api/signature-settings/general
 *   kelompok  -> /api/signature-settings/payroll-groups[/{id}]
 *   bidang    -> /api/signature-settings/divisions[/{id}]
 *
 * `http` disuntikkan dari luar (lihat penanda-tangan.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createSignatureApiRepository(httpClient);
 *   const rows = await repository.listOwners("bidang");
 */
import type { HttpClient } from "@/lib/http-client";

import type { GeneralSignatureSetting, OwnerSignatureSetting, OwnerSignatureSummary } from "../domain/signature";
import type { SignatureOwnerKind } from "../domain/signature-rules";
import type { SignatureRepository } from "../domain/signature-repository";

const GENERAL_PATH = "/api/signature-settings/general";

/** Alamat dasar setiap jenis pemilik penanda tangan. */
const OWNER_PATHS: Record<SignatureOwnerKind, string> = {
  kelompok: "/api/signature-settings/payroll-groups",
  bidang: "/api/signature-settings/divisions",
};

export function createSignatureApiRepository(http: HttpClient): SignatureRepository {
  return {
    async getGeneral() {
      return (await http.get<GeneralSignatureSetting>(GENERAL_PATH)).data;
    },

    updateGeneral(payload) {
      return http.put<unknown>(GENERAL_PATH, payload);
    },

    async listOwners(kind) {
      return (await http.get<OwnerSignatureSummary[]>(OWNER_PATHS[kind])).data;
    },

    async getOwner(kind, id) {
      return (await http.get<OwnerSignatureSetting>(`${OWNER_PATHS[kind]}/${id}`)).data;
    },

    updateOwner(kind, id, payload) {
      return http.put<unknown>(`${OWNER_PATHS[kind]}/${id}`, payload);
    },
  };
}
