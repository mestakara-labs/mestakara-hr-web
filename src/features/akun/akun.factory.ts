/**
 * PERAKIT FITUR AKUN (Manajemen Akun).
 *
 *   httpClient ──► createUserAccountApiRepository ──► akunModule.repository
 *
 *   const accounts = await akunModule.repository.list();
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createUserAccountApiRepository } from "./data/user-account-api-repository";

export function createAkunModule(http: HttpClient) {
  return {
    repository: createUserAccountApiRepository(http),
  };
}

/** Modul akun yang siap dipakai di browser. */
export const akunModule = createAkunModule(httpClient);
