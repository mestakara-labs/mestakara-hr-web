import { Suspense } from "react";

import { FreshOnEachVisit } from "@/components/shared/FreshOnEachVisit";
import { PageLoading } from "@/components/shared/PageState";
import { OvertimeDetailPage } from "@/features/approval-lembur/presentation/OvertimeDetailPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/** DETAIL LEMBUR: /dashboard/approval-lembur/{id} — `id` dibaca di dalam <Suspense>. */
export default function DetailLembur({ params }: PageProps<"/dashboard/approval-lembur/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DetailLemburContent params={params} />
    </Suspense>
  );
}

async function DetailLemburContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <FreshOnEachVisit>
      <OvertimeDetailPage id={id} />
    </FreshOnEachVisit>
  );
}
