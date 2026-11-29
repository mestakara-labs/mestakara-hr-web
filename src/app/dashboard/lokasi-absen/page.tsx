import { LokasiAbsenListPage } from "@/features/lokasi-absen/presentation/LokasiAbsenListPage";

/**
 * Halaman ini baru tampil SETELAH sesi login dicek oleh RequireAuth
 * (src/app/dashboard/layout.tsx), jadi tidak bisa tampil instan saat navigasi.
 */
export const instant = false;

export default function LokasiAbsen() {
  return <LokasiAbsenListPage />;
}
