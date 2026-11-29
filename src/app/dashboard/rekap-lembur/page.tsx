import { RekapLemburPage } from "@/features/rekap-lembur/presentation/RekapLemburPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/** REKAP LEMBUR: lembur disetujui per periode, dirangkum per karyawan (lembur.rekap). */
export default function RekapLembur() {
  return <RekapLemburPage />;
}
