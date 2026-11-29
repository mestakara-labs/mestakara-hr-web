import { Suspense } from "react";

import { FreshOnEachVisit } from "@/components/shared/FreshOnEachVisit";
import { PageLoading } from "@/components/shared/PageState";
import { ManagedEmployeesEditPage } from "@/features/akun/presentation/ManagedEmployeesEditPage";

/**
 * Halaman ini baru tampil SETELAH sesi login dicek oleh RequireAuth
 * (src/app/dashboard/layout.tsx), jadi tidak bisa tampil instan saat navigasi.
 */
export const instant = false;

/**
 * Alamat: /dashboard/manajemen-role/{id}/karyawan-dikelola
 * `id` di alamat baru diketahui saat halaman dibuka, jadi dibaca di dalam <Suspense>.
 */
export default function EditKaryawanDikelola({ params }: PageProps<"/dashboard/manajemen-role/[id]/karyawan-dikelola">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditKaryawanDikelolaContent params={params} />
    </Suspense>
  );
}

async function EditKaryawanDikelolaContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <FreshOnEachVisit>
      <ManagedEmployeesEditPage id={id} />
    </FreshOnEachVisit>
  );
}
