import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockDeleteAccount, mockGetAccount, mockUpdateAccount } from "@/lib/mock/user-account-mock";

/** GET /api/admin-accounts/{id} -> GET /admin-accounts/{id} — detail satu akun. */
export async function GET(request: NextRequest, context: RouteContext<"/api/admin-accounts/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetAccount(id));
  }

  return forward(request, `/admin-accounts/${id}`);
}

/** PUT /api/admin-accounts/{id} -> PUT /admin-accounts/{id} — ubah akun (aktif/nonaktif, reset kata sandi). */
export async function PUT(request: NextRequest, context: RouteContext<"/api/admin-accounts/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockUpdateAccount(id, await request.json(), await currentMockActor()));
  }

  return forward(request, `/admin-accounts/${id}`);
}

/** DELETE /api/admin-accounts/{id} -> DELETE /admin-accounts/{id} — hapus akun. */
export async function DELETE(request: NextRequest, context: RouteContext<"/api/admin-accounts/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockDeleteAccount(id, await currentMockActor()));
  }

  return forward(request, `/admin-accounts/${id}`);
}
