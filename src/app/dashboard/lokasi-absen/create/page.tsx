import { FreshOnEachVisit } from "@/components/shared/FreshOnEachVisit";
import { LokasiAbsenForm } from "@/features/lokasi-absen/presentation/LokasiAbsenForm";

/** Baru tampil setelah sesi login dicek oleh RequireAuth, jadi tidak instan. */
export const instant = false;

export default function TambahLokasiAbsen() {
  return (
    <FreshOnEachVisit>
      <LokasiAbsenForm />
    </FreshOnEachVisit>
  );
}
