/**
 * PERAKIT FITUR VERIFIKASI PENGAJUAN.
 *
 *   httpClient ──► createSelfServiceRequestApiRepository ──► pengajuanModule.repository
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createSelfServiceRequestApiRepository } from "./data/self-service-request-api-repository";

export function createPengajuanModule(http: HttpClient) {
  return {
    repository: createSelfServiceRequestApiRepository(http),
  };
}

export const pengajuanModule = createPengajuanModule(httpClient);
