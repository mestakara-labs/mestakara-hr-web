import { NextRequest } from "next/server";

import type { RejectOvertimePayload } from "@/features/approval-lembur/domain/overtime-request";
import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockRejectOvertimeBulk } from "@/lib/mock/mobile/overtime-request-mock";

/**
 * POST /api/overtime-requests/reject-bulk -> POST /overtime-requests/reject-bulk — { ids, reason_code, reason, note_for_employee? }.
 * Jawaban: { rejected: [{ id }], failed: [{ id, message }] } (Tambahan C).
 */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    const body = (await request.json()) as RejectOvertimePayload & { ids: string[] };
    return toNextResponse(mockRejectOvertimeBulk(body.ids, body, await currentMockActor()));
  }

  return forward(request, "/overtime-requests/reject-bulk");
}
