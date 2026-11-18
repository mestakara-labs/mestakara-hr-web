/**
 * PERAKIT FITUR BIDANG: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createDivisionApiRepository ──► bidangModule.repository
 *
 * Halaman cukup memakai `bidangModule`:
 *
 *   const divisions = await bidangModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createBidangModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createDivisionApiRepository } from "./data/division-api-repository";

export function createBidangModule(http: HttpClient) {
  return {
    repository: createDivisionApiRepository(http),
  };
}

/**
 * Modul bidang yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const bidangModule = createBidangModule(httpClient);
