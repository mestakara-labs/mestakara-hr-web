import { Suspense } from "react";

import { PageLoading } from "@/components/shared/PageState";
import { PayrollEmployeePage } from "@/features/daftar-upah/presentation/employee/PayrollEmployeePage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/** DETAIL UPAH KARYAWAN: /dashboard/upah/daftar-upah/{id karyawan} — `employeeId` dibaca di dalam <Suspense>. */
export default function DetailUpahKaryawan({ params }: PageProps<"/dashboard/upah/daftar-upah/[employeeId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DetailUpahContent params={params} />
    </Suspense>
  );
}

async function DetailUpahContent({ params }: { params: Promise<{ employeeId: string }> }) {
  const { employeeId } = await params;
  return <PayrollEmployeePage key={employeeId} employeeId={employeeId} />;
}
