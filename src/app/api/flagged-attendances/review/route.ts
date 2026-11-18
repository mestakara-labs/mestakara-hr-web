import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockReviewFlagged } from "@/lib/mock/mobile/flagged-mock";

/** POST /api/flagged-attendances/review -> POST /flagged-attendances/review — { ids, note }: tandai sudah ditinjau. */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    const body = (await request.json()) as { ids: string[]; note: string };
    return toNextResponse(mockReviewFlagged(body.ids, body.note ?? "", await currentMockActor()));
  }

  return forward(request, "/flagged-attendances/review");
}
