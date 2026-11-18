import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockLeaveRecap } from "@/lib/mock/mobile/self-service-mock";

/** GET /api/leave-recap?year=&per_page=all -> GET /leave-recap — akumulasi izin & cuti per karyawan. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockLeaveRecap(Number(request.nextUrl.searchParams.get("year")) || new Date().getFullYear()));
  }

  return forward(request, "/leave-recap");
}
