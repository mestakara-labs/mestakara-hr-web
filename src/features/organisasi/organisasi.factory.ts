/**
 * PERAKIT FITUR ORGANISASI: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createOrganizationApiRepository ──► organisasiModule.repository
 *
 * Halaman cukup memakai `organisasiModule`:
 *
 *   const organization = await organisasiModule.repository.get();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createOrganisasiModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createOrganizationApiRepository } from "./data/organization-api-repository";

export function createOrganisasiModule(http: HttpClient) {
  return {
    repository: createOrganizationApiRepository(http),
  };
}

/**
 * Modul organisasi yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const organisasiModule = createOrganisasiModule(httpClient);
