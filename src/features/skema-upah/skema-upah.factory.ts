/**
 * PERAKIT FITUR SKEMA UPAH: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createWageSchemeApiRepository ──► skemaUpahModule.repository
 *
 * Halaman cukup memakai `skemaUpahModule`:
 *
 *   const rows = await skemaUpahModule.repository.list({ period });
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createSkemaUpahModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createWageSchemeApiRepository } from "./data/wage-scheme-api-repository";

export function createSkemaUpahModule(http: HttpClient) {
  return {
    repository: createWageSchemeApiRepository(http),
  };
}

/**
 * Modul skema upah yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const skemaUpahModule = createSkemaUpahModule(httpClient);
