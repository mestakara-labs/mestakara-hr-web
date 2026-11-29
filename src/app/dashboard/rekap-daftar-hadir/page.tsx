import { Suspense } from "react";

import { PageLoading } from "@/components/shared/PageState";
import { RekapHadirPage } from "@/features/rekap-hadir/presentation/RekapHadirPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/**
 * REKAP DAFTAR HADIR (dulu "Absen Bertanda"; alamat tetap). Tab dibaca dari alamat (?tab=mood) lewat useSearchParams,
 * jadi dibungkus Suspense supaya halaman tetap bisa di-prerender saat build.
 */
export default function RekapDaftarHadir() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RekapHadirPage />
    </Suspense>
  );
}
