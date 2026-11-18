/**
 * PERAKIT FITUR PENGATURAN LEMBUR: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createOvertimeSettingApiRepository ──► pengaturanLemburModule.repository
 *
 * Halaman cukup memakai `pengaturanLemburModule`:
 *
 *   const setting = await pengaturanLemburModule.repository.get();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createPengaturanLemburModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createOvertimeSettingApiRepository } from "./data/overtime-setting-api-repository";

export function createPengaturanLemburModule(http: HttpClient) {
  return {
    repository: createOvertimeSettingApiRepository(http),
  };
}

/**
 * Modul Pengaturan Lembur yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const pengaturanLemburModule = createPengaturanLemburModule(httpClient);
