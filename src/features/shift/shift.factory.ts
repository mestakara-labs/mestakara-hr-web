/**
 * PERAKIT FITUR SHIFT: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createShiftApiRepository ──► shiftModule.repository
 *
 * Halaman cukup memakai `shiftModule`:
 *
 *   const shifts = await shiftModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createShiftModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createShiftApiRepository } from "./data/shift-api-repository";

export function createShiftModule(http: HttpClient) {
  return {
    repository: createShiftApiRepository(http),
  };
}

/**
 * Modul shift yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const shiftModule = createShiftModule(httpClient);
