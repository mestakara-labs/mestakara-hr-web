import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor, currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockRevokeMobileTokens } from "@/lib/mock/mobile/account-mock";

/** POST /api/mobile-accounts/{user}/revoke-tokens — cabut semua token (ikatan HP tetap). */
export async function POST(request: NextRequest, context: RouteContext<"/api/mobile-accounts/[id]/revoke-tokens">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockRevokeMobileTokens(id, await currentMockSubUnitId(), await currentMockActor()));
  }

  return forward(request, `/mobile-accounts/${id}/revoke-tokens`);
}
