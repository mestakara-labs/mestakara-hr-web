import { AturanPengajuanPage } from "@/features/layanan-mandiri/presentation/AturanPengajuanPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

export default function AturanPengajuan() {
  return <AturanPengajuanPage />;
}
