/**
 * HASIL AKSI MASSAL -> toast (desain v2, pola bersama B.6), termasuk hasil SEBAGIAN GAGAL.
 *
 * Bentuk jawaban server untuk aksi massal (docs/prompt-backend-desain-v2.md):
 *   { approved: [{ id }], failed: [{ id, message }] }
 *
 *   showBulkResult({ succeeded: 3, failed: [], noun: "pengajuan", verb: "disetujui" })
 *     -> toast hijau  "3 pengajuan disetujui"
 *   showBulkResult({ succeeded: 2, failed: [{ id, message: "Periode dikunci" }], noun: "pengajuan", verb: "disetujui" })
 *     -> toast kuning "2 pengajuan disetujui, 1 gagal" + alasan gagal
 *   showBulkResult({ succeeded: 0, failed: [...] , ... })
 *     -> toast merah  "Semua pengajuan gagal disetujui" + alasan
 */
import { toast } from "@mestakara/ui/sonner";

/** Satu baris yang gagal diproses. */
export interface BulkFailure {
  id: string;
  message: string;
  /** Nama yang mudah dikenali, mis. nama karyawan; kosong = pakai `id` */
  label?: string;
}

interface BulkResultInput {
  succeeded: number;
  failed: BulkFailure[];
  /** Kata benda, mis. "pengajuan", "lembur", "absen" */
  noun: string;
  /** Kata kerja pasif, mis. "disetujui", "ditinjau" */
  verb: string;
}

/** Paling banyak sekian alasan gagal yang ditulis di toast; sisanya diringkas "dan N lainnya". */
const MAX_REASONS = 3;

export function showBulkResult({ succeeded, failed, noun, verb }: BulkResultInput): void {
  if (failed.length === 0) {
    toast.success(`${succeeded} ${noun} ${verb}`);
    return;
  }

  const reasons = describeFailures(failed);
  if (succeeded === 0) {
    toast.error(`Semua ${noun} gagal ${verb}`, { description: reasons });
    return;
  }
  toast.warning(`${succeeded} ${noun} ${verb}, ${failed.length} gagal`, { description: reasons });
}

/** "Siti: Periode dikunci; Asep: Lampiran belum lengkap; dan 2 lainnya" */
export function describeFailures(failed: BulkFailure[]): string {
  const shown = failed.slice(0, MAX_REASONS).map((item) => `${item.label ?? item.id}: ${item.message}`);
  const rest = failed.length - shown.length;
  return rest > 0 ? `${shown.join("; ")}; dan ${rest} lainnya` : shown.join("; ");
}
