import { RekapIzinCutiPage } from "@/features/layanan-mandiri/presentation/RekapIzinCutiPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

export default function RekapIzinCuti() {
  return <RekapIzinCutiPage />;
}
