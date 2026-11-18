import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockPayslipSummary } from "@/lib/mock/mobile/self-service-mock";

/** GET /api/payslips/summary?period=YYYY-MM -> GET /payslips/summary */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockPayslipSummary(request.nextUrl.searchParams.get("period") ?? ""));
  }

  return forward(request, "/payslips/summary");
}
