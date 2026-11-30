/**
 * PERAKIT FITUR KONVERSI FINGER PRINT.
 *
 *   httpClient ──► createConversionApiRepository ──► konversiFingerPrintModule.conversions
 *              └─► createMappingApiRepository    ──► konversiFingerPrintModule.mappings
 *
 *   const { items } = await konversiFingerPrintModule.conversions.list({ period: "2026-10" });
 *   await konversiFingerPrintModule.mappings.saveMany({ conversion_id, items });
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createConversionApiRepository } from "./data/conversion-api-repository";
import { createMappingApiRepository } from "./data/mapping-api-repository";

export function createKonversiFingerPrintModule(http: HttpClient) {
  return {
    conversions: createConversionApiRepository(http),
    mappings: createMappingApiRepository(http),
  };
}

/** Modul siap pakai di browser. */
export const konversiFingerPrintModule = createKonversiFingerPrintModule(httpClient);
