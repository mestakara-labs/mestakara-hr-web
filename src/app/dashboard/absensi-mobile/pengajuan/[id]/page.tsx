import { Suspense } from "react";

import { FreshOnEachVisit } from "@/components/shared/FreshOnEachVisit";
import { PageLoading } from "@/components/shared/PageState";
import { PengajuanDetailPage } from "@/features/pengajuan/presentation/PengajuanDetailPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/** Alamat: /dashboard/absensi-mobile/pengajuan/{id} — `id` dibaca di dalam <Suspense>. */
export default function DetailPengajuan({ params }: PageProps<"/dashboard/absensi-mobile/pengajuan/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DetailPengajuanContent params={params} />
    </Suspense>
  );
}

async function DetailPengajuanContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <FreshOnEachVisit>
      <PengajuanDetailPage id={id} />
    </FreshOnEachVisit>
  );
}
