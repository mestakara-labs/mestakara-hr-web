import { JenisIzinCutiPage } from "@/features/layanan-mandiri/presentation/JenisIzinCutiPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

export default function JenisIzinCuti() {
  return <JenisIzinCutiPage />;
}
