import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockCreateLeaveType, mockListLeaveTypes } from "@/lib/mock/mobile/self-service-mock";

/** GET /api/leave-types -> GET /leave-types — jenis izin & cuti (layanan-mandiri.atur). */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockListLeaveTypes());
  }

  return forward(request, "/leave-types");
}

/** POST /api/leave-types -> POST /leave-types */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    return toNextResponse(mockCreateLeaveType(await request.json(), await currentMockActor()));
  }

  return forward(request, "/leave-types");
}
