import { ApprovalLemburPage } from "@/features/approval-lembur/presentation/ApprovalLemburPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

/** APPROVAL LEMBUR: lembur dari aplikasi mobile yang sudah disetujui atasan (lembur.approval). */
export default function ApprovalLembur() {
  return <ApprovalLemburPage />;
}
