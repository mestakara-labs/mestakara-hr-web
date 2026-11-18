/**
 * PERAKIT FITUR AUTH: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createAuthApiRepository ──► authModule.repository
 *
 * Halaman cukup memakai `authModule`:
 *
 *   const user = await authModule.repository.me();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createAuthModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createAuthApiRepository } from "./data/auth-api-repository";

export function createAuthModule(http: HttpClient) {
  return {
    repository: createAuthApiRepository(http),
  };
}

/**
 * Modul auth yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const authModule = createAuthModule(httpClient);
