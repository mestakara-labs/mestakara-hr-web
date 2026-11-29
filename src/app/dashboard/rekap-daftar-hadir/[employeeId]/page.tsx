import { Suspense } from "react";

import { PageLoading } from "@/components/shared/PageState";
import { EmployeeAttendancePage } from "@/features/rekap-hadir/presentation/employee/EmployeeAttendancePage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/**
 * DETAIL ABSENSI KARYAWAN: /dashboard/rekap-daftar-hadir/{id karyawan}?date_from=&date_to=
 * `employeeId` & rentang dari alamat dibaca di dalam <Suspense>.
 */
export default function DetailAbsensiKaryawan({ params }: PageProps<"/dashboard/rekap-daftar-hadir/[employeeId]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DetailAbsensiKaryawanContent params={params} />
    </Suspense>
  );
}

async function DetailAbsensiKaryawanContent({ params }: { params: Promise<{ employeeId: string }> }) {
  const { employeeId } = await params;
  return <EmployeeAttendancePage key={employeeId} employeeId={employeeId} />;
}
