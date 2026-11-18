import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockMobileDashboardSummary } from "@/lib/mock/mobile/dashboard-mobile-mock";

/** GET /api/dashboard/mobile-summary -> GET /dashboard/mobile-summary — ringkasan Absensi Mobile & Kesejahteraan. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(await mockMobileDashboardSummary(await currentMockSubUnitId()));
  }

  return forward(request, "/dashboard/mobile-summary");
}
