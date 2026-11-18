/**
 * PERAKIT FITUR MUTASI: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createTransferApiRepository ──► mutasiModule.repository
 *
 * Halaman cukup memakai `mutasiModule`:
 *
 *   const transfers = await mutasiModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createMutasiModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createTransferApiRepository } from "./data/transfer-api-repository";

export function createMutasiModule(http: HttpClient) {
  return {
    repository: createTransferApiRepository(http),
  };
}

/**
 * Modul mutasi yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const mutasiModule = createMutasiModule(httpClient);
