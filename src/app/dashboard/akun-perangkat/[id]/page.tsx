import { Suspense } from "react";

import { FreshOnEachVisit } from "@/components/shared/FreshOnEachVisit";
import { PageLoading } from "@/components/shared/PageState";
import { AkunMobileDetailPage } from "@/features/akun-mobile/presentation/AkunMobileDetailPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/** Alamat: /dashboard/akun-perangkat/{id akun} — `id` dibaca di dalam <Suspense>. */
export default function DetailAkunMobile({ params }: PageProps<"/dashboard/akun-perangkat/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DetailAkunMobileContent params={params} />
    </Suspense>
  );
}

async function DetailAkunMobileContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <FreshOnEachVisit>
      <AkunMobileDetailPage userId={id} />
    </FreshOnEachVisit>
  );
}
