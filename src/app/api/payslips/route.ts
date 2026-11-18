import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockListPayslips } from "@/lib/mock/mobile/self-service-mock";

/** GET /api/payslips?period=YYYY-MM&per_page=all -> GET /payslips — status slip di aplikasi. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockListPayslips(request.nextUrl.searchParams.get("period") ?? ""));
  }

  return forward(request, "/payslips");
}
