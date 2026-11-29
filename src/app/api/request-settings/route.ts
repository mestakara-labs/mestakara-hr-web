import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockGetSettings, mockUpdateSettings } from "@/lib/mock/mobile/self-service-mock";

/** GET /api/request-settings -> GET /request-settings — aturan pengajuan. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetSettings());
  }

  return forward(request, "/request-settings");
}

/** PUT /api/request-settings -> PUT /request-settings */
export async function PUT(request: NextRequest) {
  if (isMockMode()) {
    return toNextResponse(mockUpdateSettings(await request.json(), await currentMockActor()));
  }

  return forward(request, "/request-settings");
}
