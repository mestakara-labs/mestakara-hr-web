/**
 * PERAKIT FITUR JABATAN KARYAWAN: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createAssignmentApiRepository ──► jabatanKaryawanModule.repository
 *
 * Halaman cukup memakai `jabatanKaryawanModule`:
 *
 *   const assignments = await jabatanKaryawanModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createJabatanKaryawanModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createAssignmentApiRepository } from "./data/assignment-api-repository";

export function createJabatanKaryawanModule(http: HttpClient) {
  return {
    repository: createAssignmentApiRepository(http),
  };
}

/**
 * Modul jabatan karyawan yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user.
 */
export const jabatanKaryawanModule = createJabatanKaryawanModule(httpClient);
