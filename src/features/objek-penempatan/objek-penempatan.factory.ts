/**
 * PERAKIT FITUR OBJEK PENEMPATAN: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createPlacementObjectApiRepository ──► objekPenempatanModule.repository
 *
 * Halaman cukup memakai `objekPenempatanModule`:
 *
 *   const placementObjects = await objekPenempatanModule.repository.list();
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createObjekPenempatanModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createPlacementObjectApiRepository } from "./data/placement-object-api-repository";

export function createObjekPenempatanModule(http: HttpClient) {
  return {
    repository: createPlacementObjectApiRepository(http),
  };
}

/**
 * Modul objek penempatan yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user.
 */
export const objekPenempatanModule = createObjekPenempatanModule(httpClient);
