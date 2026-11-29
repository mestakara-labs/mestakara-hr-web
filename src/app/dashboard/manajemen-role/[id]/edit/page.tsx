import { Suspense } from "react";

import { FreshOnEachVisit } from "@/components/shared/FreshOnEachVisit";
import { PageLoading } from "@/components/shared/PageState";
import { AkunEditPage } from "@/features/akun/presentation/AkunEditPage";

/**
 * Halaman ini baru tampil SETELAH sesi login dicek oleh RequireAuth
 * (src/app/dashboard/layout.tsx), jadi tidak bisa tampil instan saat navigasi.
 */
export const instant = false;

/**
 * Alamat: /dashboard/manajemen-role/{id}/edit
 * `id` di alamat baru diketahui saat halaman dibuka, jadi dibaca di dalam <Suspense>.
 */
export default function EditAkun({ params }: PageProps<"/dashboard/manajemen-role/[id]/edit">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditAkunContent params={params} />
    </Suspense>
  );
}

async function EditAkunContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <FreshOnEachVisit>
      <AkunEditPage id={id} />
    </FreshOnEachVisit>
  );
}
