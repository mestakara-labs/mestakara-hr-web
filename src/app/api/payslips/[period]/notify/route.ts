import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockNotifyPayslips } from "@/lib/mock/mobile/self-service-mock";

/** POST /api/payslips/{period}/notify -> POST /payslips/{period}/notify — kirim ulang notifikasi slip. */
export async function POST(request: NextRequest, context: RouteContext<"/api/payslips/[period]/notify">) {
  const { period } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockNotifyPayslips(period));
  }

  return forward(request, `/payslips/${period}/notify`);
}
