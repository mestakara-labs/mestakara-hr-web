/**
 * PERAKIT FITUR PENONAKTIFAN: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createTerminationApiRepository ──► penonaktifanModule.repository
 *
 * Halaman cukup memakai `penonaktifanModule`:
 *
 *   const terminations = await penonaktifanModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createPenonaktifanModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createTerminationApiRepository } from "./data/termination-api-repository";

export function createPenonaktifanModule(http: HttpClient) {
  return {
    repository: createTerminationApiRepository(http),
  };
}

/**
 * Modul penonaktifan yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const penonaktifanModule = createPenonaktifanModule(httpClient);
