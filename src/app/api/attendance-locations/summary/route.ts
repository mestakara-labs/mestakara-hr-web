import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockLocationSummary } from "@/lib/mock/mobile/location-mock";

/** GET /api/attendance-locations/summary -> GET /attendance-locations/summary — angka ringkasan. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockLocationSummary());
  }

  return forward(request, "/attendance-locations/summary");
}
