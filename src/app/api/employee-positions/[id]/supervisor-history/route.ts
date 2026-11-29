import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockGetSupervisorHistory } from "@/lib/mock/supervisor-mock";

/**
 * GET /api/employee-positions/{id}/supervisor-history -> GET /employee-positions/{id}/supervisor-history
 * — riwayat perubahan atasan satu penugasan, terbaru di atas.
 */
export async function GET(
  request: NextRequest,
  context: RouteContext<"/api/employee-positions/[id]/supervisor-history">,
) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockGetSupervisorHistory(id));
  }

  return forward(request, `/employee-positions/${id}/supervisor-history`);
}
