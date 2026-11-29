import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockSetMobileAccountActive } from "@/lib/mock/mobile/account-mock";
import { mockSetAccountActive } from "@/lib/mock/user-account-mock";

/** POST /api/admin-accounts/{id}/activate -> POST /admin-accounts/{id}/activate — aktifkan akun. */
export async function POST(request: NextRequest, context: RouteContext<"/api/admin-accounts/[id]/activate">) {
  const { id } = await context.params;

  if (isMockMode()) {
    const actor = await currentMockActor();
    // Akun mobile karyawan (Akun & Perangkat) dan akun web memakai endpoint yang sama.
    return toNextResponse(mockSetMobileAccountActive(id, true, actor) ?? mockSetAccountActive(id, true, actor));
  }

  return forward(request, `/admin-accounts/${id}/activate`);
}
