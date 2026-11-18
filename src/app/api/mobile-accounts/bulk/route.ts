import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockBulkCreateMobileAccounts } from "@/lib/mock/mobile/account-mock";

/** POST /api/mobile-accounts/bulk -> POST /mobile-accounts/bulk — buat akun massal { employee_ids }. */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    const body = (await request.json()) as { employee_ids: string[] };
    return toNextResponse(mockBulkCreateMobileAccounts(body.employee_ids, await currentMockActor()));
  }

  return forward(request, "/mobile-accounts/bulk");
}
