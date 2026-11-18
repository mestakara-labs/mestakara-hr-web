import { AbsenBertandaPage } from "@/features/absen-bertanda/presentation/AbsenBertandaPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

export default function AbsenBertanda() {
  return <AbsenBertandaPage />;
}
