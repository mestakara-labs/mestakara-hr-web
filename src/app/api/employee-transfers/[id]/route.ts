import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { mockCurrentUserName } from "@/lib/mock/current-user";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockDeleteTransfer, mockGetTransfer, mockUpdateTransfer } from "@/lib/mock/transfer-mock";

/** GET /api/employee-transfers/{id} -> GET /employee-transfers/{id} — detail satu usulan mutasi. */
export async function GET(request: NextRequest, context: RouteContext<"/api/employee-transfers/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockGetTransfer(id));
  }

  return forward(request, `/employee-transfers/${id}`);
}

/**
 * PUT /api/employee-transfers/{id} -> PUT /employee-transfers/{id} — ubah usulan Draf / Menunggu Dokumen.
 * Dikirim sebagai multipart/form-data karena bisa berisi scan SK.
 */
export async function PUT(request: NextRequest, context: RouteContext<"/api/employee-transfers/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(await mockUpdateTransfer(id, await request.formData(), await mockCurrentUserName()));
  }

  return forward(request, `/employee-transfers/${id}`);
}

/** DELETE /api/employee-transfers/{id} -> DELETE /employee-transfers/{id} — hapus usulan Draf. */
export async function DELETE(request: NextRequest, context: RouteContext<"/api/employee-transfers/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockDeleteTransfer(id));
  }

  return forward(request, `/employee-transfers/${id}`);
}
