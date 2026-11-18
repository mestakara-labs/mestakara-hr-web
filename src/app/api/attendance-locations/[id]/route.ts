import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockDeleteLocation, mockGetLocation, mockUpdateLocation } from "@/lib/mock/mobile/location-mock";

/** GET /api/attendance-locations/{id} -> GET /attendance-locations/{id} */
export async function GET(request: NextRequest, context: RouteContext<"/api/attendance-locations/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetLocation(id));
  }

  return forward(request, `/attendance-locations/${id}`);
}

/** PUT /api/attendance-locations/{id} -> PUT /attendance-locations/{id} — ubah lokasi + regu pemakainya. */
export async function PUT(request: NextRequest, context: RouteContext<"/api/attendance-locations/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockUpdateLocation(id, await request.json(), await currentMockActor()));
  }

  return forward(request, `/attendance-locations/${id}`);
}

/** DELETE /api/attendance-locations/{id} — hanya lokasi yang belum pernah dipakai absen. */
export async function DELETE(request: NextRequest, context: RouteContext<"/api/attendance-locations/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockDeleteLocation(id, await currentMockActor()));
  }

  return forward(request, `/attendance-locations/${id}`);
}
