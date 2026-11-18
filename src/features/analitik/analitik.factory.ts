/**
 * PERAKIT FITUR ANALITIK: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createAnalyticsApiRepository ──► analitikModule.repository
 *
 * Halaman cukup memakai `analitikModule`:
 *
 *   const result = await analitikModule.repository.get(toAnalyticsQuery(state));
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createAnalitikModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createAnalyticsApiRepository } from "./data/analytics-api-repository";

export function createAnalitikModule(http: HttpClient) {
  return {
    repository: createAnalyticsApiRepository(http),
  };
}

/**
 * Modul analitik yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const analitikModule = createAnalitikModule(httpClient);
