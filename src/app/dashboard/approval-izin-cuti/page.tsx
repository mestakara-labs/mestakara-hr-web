import { VerifikasiPengajuanPage } from "@/features/pengajuan/presentation/VerifikasiPengajuanPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

export default function VerifikasiPengajuan() {
  return <VerifikasiPengajuanPage />;
}
