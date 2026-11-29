import { AkunMobileListPage } from "@/features/akun-mobile/presentation/AkunMobileListPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

export default function AkunPerangkat() {
  return <AkunMobileListPage />;
}
