/**
 * PERAKIT FITUR ABSEN BERTANDA.
 *
 *   httpClient ──► createFlaggedAttendanceApiRepository ──► absenBertandaModule.repository
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createFlaggedAttendanceApiRepository } from "./data/flagged-attendance-api-repository";

export function createAbsenBertandaModule(http: HttpClient) {
  return {
    repository: createFlaggedAttendanceApiRepository(http),
  };
}

export const absenBertandaModule = createAbsenBertandaModule(httpClient);
