import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor, currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockGetMobileAccount, mockUpdateMobileUsername } from "@/lib/mock/mobile/account-mock";

/** GET /api/mobile-accounts/{user} -> GET /mobile-accounts/{user} — detail akun. */
export async function GET(request: NextRequest, context: RouteContext<"/api/mobile-accounts/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetMobileAccount(id, await currentMockSubUnitId()));
  }

  return forward(request, `/mobile-accounts/${id}`);
}

/** PUT /api/mobile-accounts/{user} -> PUT /mobile-accounts/{user} — ubah username { username }. */
export async function PUT(request: NextRequest, context: RouteContext<"/api/mobile-accounts/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    const body = (await request.json()) as { username: string };
    return toNextResponse(mockUpdateMobileUsername(id, body.username, await currentMockActor()));
  }

  return forward(request, `/mobile-accounts/${id}`);
}
