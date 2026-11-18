import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockMobileAccountSummary } from "@/lib/mock/mobile/account-mock";

/** GET /api/mobile-accounts/summary -> GET /mobile-accounts/summary — angka ringkasan. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockMobileAccountSummary(await currentMockSubUnitId()));
  }

  return forward(request, "/mobile-accounts/summary");
}
