import { connection, NextRequest } from "next/server";

import type { ConversionCategory } from "@/features/konversi-finger-print";
import { forward } from "@/lib/api-client";
import { mockListConversions, mockUploadConversion } from "@/lib/mock/attendance/fingerprint-conversion-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/fingerprint-conversions -> GET /fingerprint-conversions — riwayat konversi + kartu ringkasan `?period=YYYY-MM&employee_category=&page=`. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    return toNextResponse(
      await mockListConversions({
        period: params.get("period") ?? "",
        employee_category: (params.get("employee_category") || undefined) as ConversionCategory | undefined,
        page: Number(params.get("page")) || 1,
      }),
    );
  }

  return forward(request, "/fingerprint-conversions");
}

/** POST /api/fingerprint-conversions -> POST /fingerprint-conversions — unggah & baca file mesin (multipart: file, period, employee_category, sub_unit_id?, replace_conversion_id?). */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    return toNextResponse(await mockUploadConversion(await request.formData()));
  }

  return forward(request, "/fingerprint-conversions");
}
