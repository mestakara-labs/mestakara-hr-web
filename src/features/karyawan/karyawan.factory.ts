/**
 * PERAKIT FITUR KARYAWAN: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createEmployeeApiRepository ──► karyawanModule.repository
 *
 * Halaman cukup memakai `karyawanModule`:
 *
 *   const employees = await karyawanModule.repository.list({ period: "2026-09" });
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createKaryawanModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createEmployeeApiRepository } from "./data/employee-api-repository";

export function createKaryawanModule(http: HttpClient) {
  return {
    repository: createEmployeeApiRepository(http),
  };
}

/**
 * Modul karyawan yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const karyawanModule = createKaryawanModule(httpClient);
