/**
 * PERAKIT FITUR APPROVAL LEMBUR.
 *
 *   httpClient ──► createOvertimeRequestApiRepository ──► approvalLemburModule.repository
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createOvertimeRequestApiRepository } from "./data/overtime-request-api-repository";

export function createApprovalLemburModule(http: HttpClient) {
  return {
    repository: createOvertimeRequestApiRepository(http),
  };
}

export const approvalLemburModule = createApprovalLemburModule(httpClient);
