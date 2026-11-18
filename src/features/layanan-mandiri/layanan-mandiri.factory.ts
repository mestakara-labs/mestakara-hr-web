/**
 * PERAKIT FITUR LAYANAN MANDIRI.
 *
 *   httpClient ──► createSelfServiceApiRepository ──► layananMandiriModule.repository
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createSelfServiceApiRepository } from "./data/self-service-api-repository";

export function createLayananMandiriModule(http: HttpClient) {
  return {
    repository: createSelfServiceApiRepository(http),
  };
}

export const layananMandiriModule = createLayananMandiriModule(httpClient);
