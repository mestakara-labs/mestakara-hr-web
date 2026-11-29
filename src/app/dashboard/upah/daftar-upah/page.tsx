import { Suspense } from "react";

import { PageLoading } from "@/components/shared/PageState";
import { DaftarUpahPage } from "@/features/daftar-upah/presentation/DaftarUpahPage";
import { DaftarUpahTabs } from "@/features/daftar-upah/presentation/DaftarUpahTabs";
import { SlipMobilePage } from "@/features/layanan-mandiri/presentation/SlipMobilePage";

/**
 * Halaman ini baru tampil SETELAH sesi login dicek oleh RequireAuth
 * (src/app/dashboard/layout.tsx), jadi tidak bisa tampil instan saat navigasi.
 */
export const instant = false;

/** DAFTAR UPAH: tab Daftar Upah (bawaan) | Slip di Aplikasi (`?tab=slip`, desain v2). Tab dibaca di dalam <Suspense>. */
export default function DaftarUpah({ searchParams }: PageProps<"/dashboard/upah/daftar-upah">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <DaftarUpahContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DaftarUpahContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { tab } = await searchParams;
  return tab === "slip" ? <SlipMobilePage tabs={<DaftarUpahTabs active="slip" />} /> : <DaftarUpahPage tabs={<DaftarUpahTabs active="payroll" />} />;
}
