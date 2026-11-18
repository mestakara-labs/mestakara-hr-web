/**
 * PERAKIT FITUR JABATAN: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createPositionApiRepository ──► jabatanModule.repository
 *
 * Halaman cukup memakai `jabatanModule`:
 *
 *   const positions = await jabatanModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createJabatanModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createPositionApiRepository } from "./data/position-api-repository";

export function createJabatanModule(http: HttpClient) {
  return {
    repository: createPositionApiRepository(http),
  };
}

/**
 * Modul jabatan yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user.
 */
export const jabatanModule = createJabatanModule(httpClient);
