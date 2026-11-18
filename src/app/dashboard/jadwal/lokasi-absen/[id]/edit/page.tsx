import { Suspense } from "react";

import { FreshOnEachVisit } from "@/components/shared/FreshOnEachVisit";
import { PageLoading } from "@/components/shared/PageState";
import { LokasiAbsenEditPage } from "@/features/lokasi-absen/presentation/LokasiAbsenEditPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/** Alamat: /dashboard/jadwal/lokasi-absen/{id}/edit — `id` dibaca di dalam <Suspense>. */
export default function EditLokasiAbsen({ params }: PageProps<"/dashboard/jadwal/lokasi-absen/[id]/edit">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditLokasiAbsenContent params={params} />
    </Suspense>
  );
}

async function EditLokasiAbsenContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <FreshOnEachVisit>
      <LokasiAbsenEditPage id={id} />
    </FreshOnEachVisit>
  );
}
