/**
 * PERAKIT FITUR KELOMPOK UPAH: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createPayrollGroupApiRepository ──► kelompokUpahModule.repository
 *
 * Halaman cukup memakai `kelompokUpahModule`:
 *
 *   const items = await kelompokUpahModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createKelompokUpahModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createPayrollGroupApiRepository } from "./data/payroll-group-api-repository";

export function createKelompokUpahModule(http: HttpClient) {
  return {
    repository: createPayrollGroupApiRepository(http),
  };
}

/**
 * Modul kelompok upah yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const kelompokUpahModule = createKelompokUpahModule(httpClient);
