import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockMappingHistory } from "@/lib/mock/attendance/machine-id-mapping-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/machine-id-mappings/{id}/history -> GET /machine-id-mappings/{id}/history — jejak perubahan satu pemetaan. */
export async function GET(request: NextRequest, context: RouteContext<"/api/machine-id-mappings/[id]/history">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockMappingHistory(id));
  }

  return forward(request, `/machine-id-mappings/${id}/history`);
}
