import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockDeleteLeaveType, mockUpdateLeaveType } from "@/lib/mock/mobile/self-service-mock";

/** PUT /api/leave-types/{id} -> PUT /leave-types/{id} */
export async function PUT(request: NextRequest, context: RouteContext<"/api/leave-types/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockUpdateLeaveType(id, await request.json(), await currentMockActor()));
  }

  return forward(request, `/leave-types/${id}`);
}

/** DELETE /api/leave-types/{id} — hanya jenis yang belum pernah dipakai pengajuan. */
export async function DELETE(request: NextRequest, context: RouteContext<"/api/leave-types/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockDeleteLeaveType(id, await currentMockActor()));
  }

  return forward(request, `/leave-types/${id}`);
}
