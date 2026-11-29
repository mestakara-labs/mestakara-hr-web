/**
 * PERAKIT FITUR DAFTAR UPAH: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createPayrollApiRepository        ──► daftarUpahModule.repository
 *   httpClient ──► createPayrollHistoryApiRepository ──► daftarUpahModule.historyRepository (riwayat upah per karyawan)
 *
 * Halaman cukup memakai `daftarUpahModule` (fitur lain juga, mis. Unggah Absensi untuk kartu biaya):
 *
 *   const payroll = await daftarUpahModule.repository.get({ period, group_by: "payroll_group" });
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createDaftarUpahModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createPayrollApiRepository } from "./data/payroll-api-repository";
import { createPayrollHistoryApiRepository } from "./data/payroll-history-api-repository";

export function createDaftarUpahModule(http: HttpClient) {
  return {
    repository: createPayrollApiRepository(http),
    historyRepository: createPayrollHistoryApiRepository(http),
  };
}

/**
 * Modul Daftar Upah yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const daftarUpahModule = createDaftarUpahModule(httpClient);
