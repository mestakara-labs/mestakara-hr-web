import { NextRequest } from "next/server";

import type { ApprovePayload } from "@/features/approval-lembur/domain/overtime-request";
import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockApproveOvertime } from "@/lib/mock/mobile/overtime-request-mock";

/**
 * POST /api/overtime-requests/{id}/approve -> POST /overtime-requests/{id}/approve —
 * { start?, end?, adjustment_reason?, note_for_employee? }; jam berbeda = penyesuaian (alasan wajib, lembur.sesuaikan).
 */
export async function POST(request: NextRequest, context: RouteContext<"/api/overtime-requests/[id]/approve">) {
  const { id } = await context.params;

  if (isMockMode()) {
    const body = (await request.json()) as ApprovePayload;
    return toNextResponse(mockApproveOvertime(id, body, await currentMockActor()));
  }

  return forward(request, `/overtime-requests/${id}/approve`);
}
