/**
 * PERAKIT FITUR HARI LIBUR: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createHolidayApiRepository ──► hariLiburModule.repository
 *
 * Halaman cukup memakai `hariLiburModule`:
 *
 *   const holidays = await hariLiburModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createHariLiburModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createHolidayApiRepository } from "./data/holiday-api-repository";

export function createHariLiburModule(http: HttpClient) {
  return {
    repository: createHolidayApiRepository(http),
  };
}

/**
 * Modul hari-libur yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const hariLiburModule = createHariLiburModule(httpClient);
