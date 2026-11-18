import { MoodPage } from "@/features/mood/presentation/MoodPage";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

export default function MoodCurhat() {
  return <MoodPage />;
}
