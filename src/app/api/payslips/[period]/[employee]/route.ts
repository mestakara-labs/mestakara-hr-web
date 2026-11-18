import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockPayslipPreview } from "@/lib/mock/mobile/self-service-mock";

/** GET /api/payslips/{period}/{employee} -> GET /payslips/{period}/{employee} — pratinjau slip seperti di aplikasi. */
export async function GET(request: NextRequest, context: RouteContext<"/api/payslips/[period]/[employee]">) {
  const { period, employee } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockPayslipPreview(period, employee));
  }

  return forward(request, `/payslips/${period}/${employee}`);
}
