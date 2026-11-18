import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockDeleteAccount, mockGetAccount, mockUpdateAccount } from "@/lib/mock/user-account-mock";

/** GET /api/users/{id} -> GET /users/{id} — detail satu akun. */
export async function GET(request: NextRequest, context: RouteContext<"/api/users/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetAccount(id));
  }

  return forward(request, `/users/${id}`);
}

/** PUT /api/users/{id} -> PUT /users/{id} — ubah akun (aktif/nonaktif, reset kata sandi). */
export async function PUT(request: NextRequest, context: RouteContext<"/api/users/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockUpdateAccount(id, await request.json(), await currentMockActor()));
  }

  return forward(request, `/users/${id}`);
}

/** DELETE /api/users/{id} -> DELETE /users/{id} — hapus akun. */
export async function DELETE(request: NextRequest, context: RouteContext<"/api/users/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockDeleteAccount(id, await currentMockActor()));
  }

  return forward(request, `/users/${id}`);
}
