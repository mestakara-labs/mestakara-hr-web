/**
 * PERAKIT FITUR REKAP LEMBUR.
 *
 *   httpClient ──► createOvertimeRecapApiRepository ──► rekapLemburModule.repository
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createOvertimeRecapApiRepository } from "./data/overtime-recap-api-repository";

export function createRekapLemburModule(http: HttpClient) {
  return {
    repository: createOvertimeRecapApiRepository(http),
  };
}

export const rekapLemburModule = createRekapLemburModule(httpClient);
