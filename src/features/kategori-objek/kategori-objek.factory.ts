/**
 * PERAKIT FITUR KATEGORI OBJEK: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createPlacementCategoryApiRepository ──► kategoriObjekModule.repository
 *
 * Halaman cukup memakai `kategoriObjekModule`:
 *
 *   const categories = await kategoriObjekModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createKategoriObjekModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createPlacementCategoryApiRepository } from "./data/placement-category-api-repository";

export function createKategoriObjekModule(http: HttpClient) {
  return {
    repository: createPlacementCategoryApiRepository(http),
  };
}

/**
 * Modul kategori objek yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user.
 */
export const kategoriObjekModule = createKategoriObjekModule(httpClient);
