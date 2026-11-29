import { Suspense } from "react";

import { PageLoading } from "@/components/shared/PageState";
import { TambahAbsenPage } from "@/features/rekap-hadir/presentation/manual/TambahAbsenPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/** TAMBAH ABSEN KARYAWAN (absen manual). Tab dibaca dari alamat (?mode=regu), jadi dibungkus Suspense. */
export default function TambahAbsenKaryawan() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TambahAbsenPage />
    </Suspense>
  );
}
