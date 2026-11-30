import type { ReactNode } from "react";
import { cn } from "cn";

/**
 * Isi sel dua baris: teks utama + keterangan kecil di bawahnya.
 *
 *   30 Nov 2026 13.40
 *   Rina Admin
 */
export function TwoLine({ main, sub, strong = false }: { main: ReactNode; sub?: ReactNode; strong?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className={cn("typo-body-s", strong ? "font-medium text-fg-heading" : "text-fg-primary")}>{main}</span>
      {sub && <span className="typo-body-s text-fg-tertiary">{sub}</span>}
    </div>
  );
}

/** "2026-11-30T06:40:00Z" -> "30 Nov 2026 13.40" (jam setempat). */
export function formatShortDateTime(isoText: string): string {
  const date = new Date(isoText);
  const day = date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  const time = date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  return `${day} ${time}`;
}
