import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockSetAccountActive } from "@/lib/mock/user-account-mock";

/** POST /api/users/{id}/activate -> POST /users/{id}/activate — aktifkan akun. */
export async function POST(request: NextRequest, context: RouteContext<"/api/users/[id]/activate">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockSetAccountActive(id, true, await currentMockActor()));
  }

  return forward(request, `/users/${id}/activate`);
}
