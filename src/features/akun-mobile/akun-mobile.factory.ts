/**
 * PERAKIT FITUR AKUN & PERANGKAT.
 *
 *   httpClient ──► createMobileAccountApiRepository ──► akunMobileModule.repository
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createMobileAccountApiRepository } from "./data/mobile-account-api-repository";

export function createAkunMobileModule(http: HttpClient) {
  return {
    repository: createMobileAccountApiRepository(http),
  };
}

/** Modul Akun & Perangkat yang siap dipakai di browser. */
export const akunMobileModule = createAkunMobileModule(httpClient);
