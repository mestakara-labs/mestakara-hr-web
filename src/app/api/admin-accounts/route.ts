import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockCreateAccount, mockListAccounts } from "@/lib/mock/user-account-mock";

/** GET /api/admin-accounts -> GET /admin-accounts — daftar akun login (khusus Admin SDM, ability akun.kelola). */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    // Data mock bisa berubah (tambah / ubah / hapus), jadi jangan dibuat statis saat build.
    await connection();
    return toNextResponse(mockListAccounts());
  }

  return forward(request, "/admin-accounts");
}

/** POST /api/admin-accounts -> POST /admin-accounts — buat akun baru. Body: CreateUserAccountPayload. */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    return toNextResponse(mockCreateAccount(await request.json(), await currentMockActor()));
  }

  return forward(request, "/admin-accounts");
}
