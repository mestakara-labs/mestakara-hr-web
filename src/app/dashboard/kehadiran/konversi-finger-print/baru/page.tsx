import { Suspense } from "react";

import { PageLoading } from "@/components/shared/PageState";
import { ConversionWizardPage } from "@/features/konversi-finger-print/presentation/ConversionWizardPage";

/** Lihat catatan `instant` di halaman Konversi Finger Print. */
export const instant = false;

export default function KonversiFileBaru() {
  // Draf & langkah dibaca dari alamat (?id=&langkah=, lewat useSearchParams), jadi perlu Suspense.
  return (
    <Suspense fallback={<PageLoading />}>
      <ConversionWizardPage />
    </Suspense>
  );
}
