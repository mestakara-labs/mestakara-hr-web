import { SlipMobilePage } from "@/features/layanan-mandiri/presentation/SlipMobilePage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

export default function SlipUpahMobile() {
  return <SlipMobilePage />;
}
