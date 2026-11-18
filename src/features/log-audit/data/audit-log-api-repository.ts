/**
 * ISI KONTRAK AuditLogRepository lewat route handler /api/audit-logs (diteruskan ke mock atau Laravel).
 *
 *   const repository = createAuditLogApiRepository(httpClient);
 *   const page = await repository.list({ from: "2026-11-01", to: "2026-11-17", search: "", action: "", entity_type: "", page: 1, per_page: 25 });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { AuditLogPage } from "../domain/audit-log";
import type { AuditLogRepository } from "../domain/audit-log-repository";

const BASE_PATH = "/api/audit-logs";

export function createAuditLogApiRepository(http: HttpClient): AuditLogRepository {
  return {
    async list(query) {
      return (await http.get<AuditLogPage>(withQuery(BASE_PATH, { ...query }))).data;
    },
  };
}
