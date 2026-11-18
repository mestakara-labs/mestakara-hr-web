/**
 * PERAKIT FITUR COST CENTER: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createCostCenterApiRepository ──► costCenterModule.repository
 *
 * Halaman cukup memakai `costCenterModule`:
 *
 *   const items = await costCenterModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createCostCenterModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createCostCenterApiRepository } from "./data/cost-center-api-repository";

export function createCostCenterModule(http: HttpClient) {
  return {
    repository: createCostCenterApiRepository(http),
  };
}

/**
 * Modul cost center yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const costCenterModule = createCostCenterModule(httpClient);
