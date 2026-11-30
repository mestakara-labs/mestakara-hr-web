import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockDeleteMapping, mockUpdateMapping } from "@/lib/mock/attendance/machine-id-mapping-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** PUT /api/machine-id-mappings/{id} -> PUT /machine-id-mappings/{id} — ubah karyawan / abaikan ID. */
export async function PUT(request: NextRequest, context: RouteContext<"/api/machine-id-mappings/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(await mockUpdateMapping(id, await request.json()));
  }

  return forward(request, `/machine-id-mappings/${id}`);
}

/** DELETE /api/machine-id-mappings/{id} -> DELETE /machine-id-mappings/{id} — lepas pasangan (juga "Pakai Lagi" untuk ID yang diabaikan). */
export async function DELETE(request: NextRequest, context: RouteContext<"/api/machine-id-mappings/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(await mockDeleteMapping(id));
  }

  return forward(request, `/machine-id-mappings/${id}`);
}
