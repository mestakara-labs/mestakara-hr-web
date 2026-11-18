import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockRequestSummary } from "@/lib/mock/mobile/request-mock";

/** GET /api/self-service-requests/summary?period=YYYY-MM -> GET /self-service-requests/summary */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockRequestSummary(request.nextUrl.searchParams.get("period") ?? ""));
  }

  return forward(request, "/self-service-requests/summary");
}
