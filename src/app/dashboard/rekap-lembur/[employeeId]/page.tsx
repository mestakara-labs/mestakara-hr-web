import { Suspense } from "react";

import { PageLoading } from "@/components/shared/PageState";
import { RecapEmployeePage } from "@/features/rekap-lembur/presentation/RecapEmployeePage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/**
 * RINCIAN KARYAWAN REKAP LEMBUR: /dashboard/rekap-lembur/{id karyawan}?date_from=&date_to=
 * `employeeId` & periode dari alamat dibaca di dalam <Suspense>.
 */
export default function RincianRekapLembur({ params }: PageProps<"/dashboard/rekap-lembur/[employeeId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <RincianContent params={params} />
    </Suspense>
  );
}

async function RincianContent({ params }: { params: Promise<{ employeeId: string }> }) {
  const { employeeId } = await params;
  return <RecapEmployeePage key={employeeId} employeeId={employeeId} />;
}
