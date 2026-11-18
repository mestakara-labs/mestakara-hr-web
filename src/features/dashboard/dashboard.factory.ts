/**
 * PERAKIT FITUR DASHBOARD: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createDashboardApiRepository ──► dashboardModule.repository
 *
 * Halaman cukup memakai `dashboardModule`:
 *
 *   const options = await dashboardModule.repository.getFilterOptions();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createDashboardModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createDashboardApiRepository } from "./data/dashboard-api-repository";

export function createDashboardModule(http: HttpClient) {
  return {
    repository: createDashboardApiRepository(http),
  };
}

/**
 * Modul dashboard yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const dashboardModule = createDashboardModule(httpClient);
