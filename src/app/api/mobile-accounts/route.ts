import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor, currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockCreateMobileAccount, mockListMobileAccounts } from "@/lib/mock/mobile/account-mock";

/** GET /api/mobile-accounts?per_page=all -> GET /mobile-accounts — satu baris per karyawan aktif (akun-mobile.lihat). */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockListMobileAccounts(await currentMockSubUnitId()));
  }

  return forward(request, "/mobile-accounts");
}

/** POST /api/mobile-accounts -> POST /mobile-accounts — buat akun mobile (akun-mobile.kelola). */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    return toNextResponse(mockCreateMobileAccount(await request.json(), await currentMockActor()));
  }

  return forward(request, "/mobile-accounts");
}
