import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockFlaggedSummary } from "@/lib/mock/mobile/flagged-mock";

/** GET /api/flagged-attendances/summary?period=YYYY-MM -> GET /flagged-attendances/summary */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockFlaggedSummary(request.nextUrl.searchParams.get("period") ?? "", await currentMockSubUnitId()));
  }

  return forward(request, "/flagged-attendances/summary");
}
