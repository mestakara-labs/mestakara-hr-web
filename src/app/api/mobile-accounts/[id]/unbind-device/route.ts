import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor, currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockUnbindMobileDevice } from "@/lib/mock/mobile/account-mock";

/** POST /api/mobile-accounts/{user}/unbind-device — { reason }; lepas ikatan HP & cabut token. */
export async function POST(request: NextRequest, context: RouteContext<"/api/mobile-accounts/[id]/unbind-device">) {
  const { id } = await context.params;

  if (isMockMode()) {
    const body = (await request.json()) as { reason: string };
    return toNextResponse(mockUnbindMobileDevice(id, body.reason, await currentMockSubUnitId(), await currentMockActor()));
  }

  return forward(request, `/mobile-accounts/${id}/unbind-device`);
}
