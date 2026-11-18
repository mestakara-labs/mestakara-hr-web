import { NextRequest, NextResponse } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { createSamplePdf } from "@/lib/mock/sample-pdf";

/**
 * GET /api/self-service-requests/{id}/attachments/{file} -> GET /self-service-requests/{id}/attachments/{file}
 * File lampiran pengajuan (`attachments[].url` dari server menunjuk ke alamat ini). Mode mock: PDF contoh.
 */
export async function GET(request: NextRequest, context: RouteContext<"/api/self-service-requests/[id]/attachments/[file]">) {
  const { id, file } = await context.params;

  if (isMockMode()) {
    const pdf = createSamplePdf(["Lampiran pengajuan (contoh)", `Pengajuan ${id}`]);
    return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf" } });
  }

  return forward(request, `/self-service-requests/${id}/attachments/${file}`);
}
