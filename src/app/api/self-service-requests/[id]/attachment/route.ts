import { NextRequest, NextResponse } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { createSamplePdf } from "@/lib/mock/sample-pdf";

/**
 * GET /api/self-service-requests/{id}/attachment — lampiran contoh di mode mock.
 * Di backend asli, `attachments[].url` menunjuk ke alamat file dari server.
 */
export async function GET(request: NextRequest, context: RouteContext<"/api/self-service-requests/[id]/attachment">) {
  const { id } = await context.params;

  if (isMockMode()) {
    const pdf = createSamplePdf(["Lampiran pengajuan (contoh)", `Pengajuan ${id}`]);
    return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf" } });
  }

  return forward(request, `/self-service-requests/${id}/attachment`);
}
