import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockListAuditLogs } from "@/lib/mock/audit-log-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/**
 * GET /api/audit-logs?from=&to=&search=&action=&entity_type=&page=&per_page= -> GET /audit-logs
 * Satu halaman log audit, terbaru di atas (khusus Admin SDM, ability audit.lihat).
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    const text = (key: string) => params.get(key) ?? "";
    return toNextResponse(
      mockListAuditLogs({
        from: text("from"),
        to: text("to"),
        search: text("search"),
        action: text("action"),
        entity_type: text("entity_type"),
        page: Number(text("page")) || 1,
        per_page: Number(text("per_page")) || undefined,
      }),
    );
  }

  return forward(request, "/audit-logs");
}
