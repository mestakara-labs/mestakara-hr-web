import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@mestakara/ui/button";

interface StepFooterProps {
  /** Tombol kiri: kembali ke langkah sebelumnya, atau "Batal" di langkah 1 */
  backLabel: string;
  onBack: () => void;
  /** Isi kanan: keterangan + tombol utama */
  children: ReactNode;
}

/**
 * Bilah tombol di bawah setiap langkah wizard:
 *
 *   ─────────────────────────────────────────────────────────────
 *   [← Kembali]                 keterangan   [Unduh] [Lanjut →]
 */
export function StepFooter({ backLabel, onBack, children }: StepFooterProps) {
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
      <Button variant="outline" onClick={onBack}>
        <ArrowLeft />
        {backLabel}
      </Button>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">{children}</div>
    </div>
  );
}
