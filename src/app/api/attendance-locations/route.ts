import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockCreateLocation, mockListLocations } from "@/lib/mock/mobile/location-mock";

/** GET /api/attendance-locations?per_page=all -> GET /attendance-locations — semua lokasi absen. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockListLocations());
  }

  return forward(request, "/attendance-locations");
}

/** POST /api/attendance-locations -> POST /attendance-locations — tambah lokasi (lokasi-absen.kelola). */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    return toNextResponse(mockCreateLocation(await request.json(), await currentMockActor()));
  }

  return forward(request, "/attendance-locations");
}
