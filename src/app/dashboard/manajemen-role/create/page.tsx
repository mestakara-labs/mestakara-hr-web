import { FreshOnEachVisit } from "@/components/shared/FreshOnEachVisit";
import { AkunCreatePage } from "@/features/akun/presentation/AkunCreatePage";

/**
 * Halaman ini baru tampil SETELAH sesi login dicek oleh RequireAuth
 * (src/app/dashboard/layout.tsx), jadi tidak bisa tampil instan saat navigasi.
 */
export const instant = false;

export default function TambahAkun() {
  return (
    <FreshOnEachVisit>
      <AkunCreatePage />
    </FreshOnEachVisit>
  );
}
