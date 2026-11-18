/**
 * PERAKIT FITUR POLA KERJA: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createWorkPatternApiRepository ──► polaKerjaModule.repository
 *
 * Halaman cukup memakai `polaKerjaModule`:
 *
 *   const patterns = await polaKerjaModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createPolaKerjaModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createWorkPatternApiRepository } from "./data/work-pattern-api-repository";

export function createPolaKerjaModule(http: HttpClient) {
  return {
    repository: createWorkPatternApiRepository(http),
  };
}

/**
 * Modul pola-kerja yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const polaKerjaModule = createPolaKerjaModule(httpClient);
