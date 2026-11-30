import { Suspense } from "react";

import { PageLoading } from "@/components/shared/PageState";
import { KonversiFingerPrintPage } from "@/features/konversi-finger-print/presentation/KonversiFingerPrintPage";

/**
 * Halaman ini baru tampil SETELAH sesi login dicek oleh RequireAuth
 * (src/app/dashboard/layout.tsx), jadi tidak bisa tampil instan saat navigasi.
 */
export const instant = false;

export default function KonversiFingerPrint() {
  // Tab yang dibuka dibaca dari alamat (?tab=pemetaan, lewat useSearchParams), jadi perlu Suspense.
  return (
    <Suspense fallback={<PageLoading />}>
      <KonversiFingerPrintPage />
    </Suspense>
  );
}
