import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockApproveOvertimeBulk } from "@/lib/mock/mobile/overtime-request-mock";

/**
 * POST /api/overtime-requests/approve-bulk -> POST /overtime-requests/approve-bulk — { ids }, disetujui sesuai jam diajukan.
 * Jawaban: { approved: [{ id, cost }], failed: [{ id, message }], totals }.
 */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    const body = (await request.json()) as { ids: string[] };
    return toNextResponse(mockApproveOvertimeBulk(body.ids, await currentMockActor()));
  }

  return forward(request, "/overtime-requests/approve-bulk");
}
