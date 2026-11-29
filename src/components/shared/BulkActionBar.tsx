import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@mestakara/ui/button";

interface BulkActionBarProps {
  /** Jumlah baris yang dipilih; 0 = bilah tidak tampil */
  count: number;
  /** Kata benda baris, mis. "absen", "pengajuan", "lembur" */
  noun: string;
  /** Tombol aksi di kanan, mis. [Tandai Sudah Ditinjau] [Koreksi Manual] */
  children: ReactNode;
  /** Kosongkan pilihan; kosong = tombol × tidak tampil */
  onClear?: () => void;
  /** Ringkasan pilihan setelah "N lembur dipilih", mis. "5 jam · Rp123.500" */
  summary?: ReactNode;
}

/**
 * BILAH AKSI MASSAL di bawah tabel saat ada baris dipilih (desain v2):
 *
 *   ┌──────────────────────────────────────────────────────────────────────┐
 *   │ 2 absen dipilih  ×                [✓ Tandai Sudah Ditinjau] [✎ Koreksi Manual] │  hijau tua, menempel di bawah layar
 *   └──────────────────────────────────────────────────────────────────────┘
 *
 * Tombol di dalamnya sebaiknya membuka BulkConfirmDialog (rekap dulu, baru dijalankan).
 */
export function BulkActionBar({ count, noun, children, onClear, summary }: BulkActionBarProps) {
  if (count === 0) return null;

  return (
    <div className="sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-sidebar px-4 py-3 text-sidebar-fg shadow-lg">
      <div className="flex items-center gap-2 typo-label-m">
        {count} {noun} dipilih
        {summary && <span className="typo-body-m font-normal"> · {summary}</span>}
        {onClear && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-7 text-sidebar-fg hover:bg-sidebar-hover hover:text-sidebar-fg"
            aria-label="Kosongkan pilihan"
            onClick={onClear}
          >
            <X />
          </Button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
