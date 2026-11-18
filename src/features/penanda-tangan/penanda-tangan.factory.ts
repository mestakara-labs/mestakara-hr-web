/**
 * PERAKIT FITUR PENANDA TANGAN: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createSignatureApiRepository ──► penandaTanganModule.repository
 *
 * Halaman cukup memakai `penandaTanganModule`:
 *
 *   const setting = await penandaTanganModule.repository.getGeneral();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createPenandaTanganModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createSignatureApiRepository } from "./data/signature-api-repository";

export function createPenandaTanganModule(http: HttpClient) {
  return {
    repository: createSignatureApiRepository(http),
  };
}

/**
 * Modul penanda tangan yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const penandaTanganModule = createPenandaTanganModule(httpClient);
