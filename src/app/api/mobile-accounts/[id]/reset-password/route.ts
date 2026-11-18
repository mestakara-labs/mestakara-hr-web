import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor, currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockResetMobilePassword } from "@/lib/mock/mobile/account-mock";

/** POST /api/mobile-accounts/{user}/reset-password — { password }; ikatan HP dilepas & token dicabut. */
export async function POST(request: NextRequest, context: RouteContext<"/api/mobile-accounts/[id]/reset-password">) {
  const { id } = await context.params;

  if (isMockMode()) {
    const body = (await request.json()) as { password: string };
    return toNextResponse(mockResetMobilePassword(id, body.password, await currentMockSubUnitId(), await currentMockActor()));
  }

  return forward(request, `/mobile-accounts/${id}/reset-password`);
}
