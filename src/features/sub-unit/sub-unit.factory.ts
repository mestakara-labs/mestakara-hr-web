/**
 * PERAKIT FITUR SUB UNIT: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createSubUnitApiRepository ──► subUnitModule.repository
 *
 * Halaman cukup memakai `subUnitModule`:
 *
 *   const subUnits = await subUnitModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createSubUnitModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createSubUnitApiRepository } from "./data/sub-unit-api-repository";

export function createSubUnitModule(http: HttpClient) {
  return {
    repository: createSubUnitApiRepository(http),
  };
}

/**
 * Modul sub unit yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user.
 */
export const subUnitModule = createSubUnitModule(httpClient);
