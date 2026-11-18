import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockPublishPayslips } from "@/lib/mock/mobile/self-service-mock";

/** POST /api/payslips/{period}/publish -> POST /payslips/{period}/publish — terbitkan slip manual. */
export async function POST(request: NextRequest, context: RouteContext<"/api/payslips/[period]/publish">) {
  const { period } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockPublishPayslips(period));
  }

  return forward(request, `/payslips/${period}/publish`);
}
