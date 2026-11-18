import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockWorkGroupMobileStats } from "@/lib/mock/mobile/location-mock";

/** GET /api/work-groups/{id}/mobile-stats?month=YYYY-MM -> GET /work-groups/{id}/mobile-stats — absen mobile regu sebulan. */
export async function GET(request: NextRequest, context: RouteContext<"/api/work-groups/[id]/mobile-stats">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockWorkGroupMobileStats(id));
  }

  return forward(request, `/work-groups/${id}/mobile-stats`);
}
