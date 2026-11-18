import { Suspense } from "react";

import { FreshOnEachVisit } from "@/components/shared/FreshOnEachVisit";
import { PageLoading } from "@/components/shared/PageState";
import { PenandaTanganOwnerPage } from "@/features/penanda-tangan/presentation/PenandaTanganOwnerPage";

/**
 * Halaman ini baru tampil SETELAH sesi login dicek oleh RequireAuth
 * (src/app/dashboard/layout.tsx), jadi tidak bisa tampil instan saat navigasi.
 */
export const instant = false;

/**
 * Alamat: /dashboard/upah/penanda-tangan/kelompok/{id}
 * `id` di alamat baru diketahui saat halaman dibuka, jadi dibaca di dalam <Suspense>.
 */
export default function AturPenandaTanganKelompok({ params }: PageProps<"/dashboard/upah/penanda-tangan/kelompok/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <AturPenandaTanganKelompokContent params={params} />
    </Suspense>
  );
}

async function AturPenandaTanganKelompokContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <FreshOnEachVisit>
      <PenandaTanganOwnerPage kind="kelompok" id={id} />
    </FreshOnEachVisit>
  );
}
