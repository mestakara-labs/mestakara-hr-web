/**
 * PERAKIT FITUR LOG AUDIT.
 *
 *   httpClient ──► createAuditLogApiRepository ──► logAuditModule.repository
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createAuditLogApiRepository } from "./data/audit-log-api-repository";

export function createLogAuditModule(http: HttpClient) {
  return {
    repository: createAuditLogApiRepository(http),
  };
}

/** Modul log audit yang siap dipakai di browser. */
export const logAuditModule = createLogAuditModule(httpClient);
