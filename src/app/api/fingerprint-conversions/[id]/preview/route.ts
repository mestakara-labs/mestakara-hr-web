import { connection, NextRequest } from "next/server";

import type { PreviewFlagFilter } from "@/features/konversi-finger-print";
import { forward } from "@/lib/api-client";
import { mockConversionPreview } from "@/lib/mock/attendance/fingerprint-conversion-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/fingerprint-conversions/{id}/preview -> GET /fingerprint-conversions/{id}/preview — Daftar Hadir hasil konversi `?search=&sub_unit_id=&flag=&page=&per_page=`. */
export async function GET(request: NextRequest, context: RouteContext<"/api/fingerprint-conversions/[id]/preview">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    return toNextResponse(
      await mockConversionPreview(id, {
        search: params.get("search") ?? "",
        sub_unit_id: params.get("sub_unit_id") ?? "",
        flag: (params.get("flag") ?? "") as PreviewFlagFilter,
        page: Number(params.get("page")) || 1,
        per_page: Number(params.get("per_page")) || 8,
      }),
    );
  }

  return forward(request, `/fingerprint-conversions/${id}/preview`);
}
