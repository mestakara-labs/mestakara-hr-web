"use client";

import { useEffect, useState, type RefObject } from "react";
import { MoveHorizontal } from "lucide-react";

interface ScrollHintProps {
  /** Pembungkus tabel; di dalamnya dicari kotak gulir tabel (`data-slot="table-container"`) */
  containerRef: RefObject<HTMLElement | null>;
  /** Jumlah kolom tabel, mis. 23 */
  columnCount: number;
  /** Kolom yang tetap terlihat, mis. "Kolom centang dan Karyawan" */
  stickyLabel?: string;
}

/**
 * Keterangan di bawah tabel yang lebih lebar dari layar:
 *
 *   ↔ Geser ke samping untuk melihat 23 kolom. Kolom centang dan Karyawan tetap terlihat.
 *
 * Hanya tampil kalau tabelnya MEMANG lebih lebar dari kotaknya (dicek ulang saat ukuran berubah).
 */
export function ScrollHint({ containerRef, columnCount, stickyLabel }: ScrollHintProps) {
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const scroller = containerRef.current?.querySelector<HTMLElement>('[data-slot="table-container"]');
    if (!scroller) return;

    const check = () => setOverflowing(scroller.scrollWidth > scroller.clientWidth + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(scroller);
    const table = scroller.querySelector("table");
    if (table) observer.observe(table);
    return () => observer.disconnect();
  }, [containerRef, columnCount]);

  if (!overflowing) return null;

  return (
    <p className="flex items-center justify-end gap-1.5 typo-body-s text-fg-tertiary">
      <MoveHorizontal className="size-3.5" />
      Geser ke samping untuk melihat {columnCount} kolom.
      {/* Kolom hanya dibekukan mulai layar md (lihat sticky.ts), jadi keterangannya juga. */}
      {stickyLabel && <span className="hidden md:inline">{` ${stickyLabel} tetap terlihat.`}</span>}
    </p>
  );
}
