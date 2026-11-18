import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockSetAccountActive } from "@/lib/mock/user-account-mock";

/**
 * POST /api/users/{id}/deactivate -> POST /users/{id}/deactivate — nonaktifkan akun (langsung keluar di semua
 * perangkat). Akun sendiri & Admin SDM aktif terakhir ditolak 422.
 */
export async function POST(request: NextRequest, context: RouteContext<"/api/users/[id]/deactivate">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockSetAccountActive(id, false, await currentMockActor()));
  }

  return forward(request, `/users/${id}/deactivate`);
}
