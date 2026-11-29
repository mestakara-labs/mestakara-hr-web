import { Suspense } from "react";

import { PageLoading } from "@/components/shared/PageState";
import { UnggahAbsensiPage } from "@/features/unggah-absensi/presentation/UnggahAbsensiPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/** UNGGAH LEMBUR (desain v2): Lembur Reguler & Lembur DW, dipisah dari Unggah Absensi. Kategori & tab dibaca dari alamat. */
export default function UnggahLembur() {
  return (
    <Suspense fallback={<PageLoading />}>
      <UnggahAbsensiPage mode="overtime" />
    </Suspense>
  );
}
