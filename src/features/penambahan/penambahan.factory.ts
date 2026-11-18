/**
 * PERAKIT FITUR PENAMBAHAN: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createActivationApiRepository ──► penambahanModule.repository
 *
 * Halaman cukup memakai `penambahanModule`:
 *
 *   const activations = await penambahanModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createPenambahanModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createActivationApiRepository } from "./data/activation-api-repository";

export function createPenambahanModule(http: HttpClient) {
  return {
    repository: createActivationApiRepository(http),
  };
}

/**
 * Modul penambahan yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const penambahanModule = createPenambahanModule(httpClient);
