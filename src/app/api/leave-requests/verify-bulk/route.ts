import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockVerifyBulk } from "@/lib/mock/mobile/request-mock";

/**
 * POST /api/leave-requests/verify-bulk -> POST /leave-requests/verify-bulk — { ids, note }.
 * Jawaban: { approved: [{ id }], failed: [{ id, message }] } (sebagian boleh gagal).
 */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    const body = (await request.json()) as { ids: string[]; note?: string };
    return toNextResponse(mockVerifyBulk(body.ids, body.note ?? "", await currentMockActor()));
  }

  return forward(request, "/leave-requests/verify-bulk");
}
