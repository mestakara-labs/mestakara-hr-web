/**
 * PERAKIT FITUR REGU KERJA: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createWorkGroupApiRepository ──► reguKerjaModule.repository
 *
 * Halaman cukup memakai `reguKerjaModule`:
 *
 *   const groups = await reguKerjaModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createReguKerjaModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createWorkGroupApiRepository } from "./data/work-group-api-repository";

export function createReguKerjaModule(http: HttpClient) {
  return {
    repository: createWorkGroupApiRepository(http),
  };
}

/**
 * Modul regu-kerja yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const reguKerjaModule = createReguKerjaModule(httpClient);
