"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Spinner } from "@mestakara/ui/spinner";

/**
 * LAPISAN MEMUAT di atas BADAN tabel saat data baru sedang diambil (pindah halaman, ganti saringan/periode):
 *
 *   ┌ Judul kolom (tetap jelas, kotak cari tetap bisa diketik) ┐
 *   │░░░░░░░░░░░░░░░ ◌ Memuat data... ░░░░░░░░░░░░░░░░░░░░░░░░│  <- baris lama diburamkan & tidak bisa diklik
 *   └──────────────────────────────────────────────────────────┘
 *
 * Taruh di dalam pembungkus tabel yang `relative`:
 *
 *   <div className="relative">
 *     <div className="overflow-x-auto ..."><Table>...</Table></div>
 *     <TableBusyOverlay show={page.refreshing} />
 *   </div>
 *
 * - Lapisan mulai tepat di bawah judul kolom (tinggi <thead> diukur sendiri).
 * - Tanda "Memuat data..." diletakkan di tengah bagian tabel yang SEDANG TERLIHAT di layar, jadi tetap kelihatan
 *   walau tabelnya panjang dan user menekan "Berikutnya" di bawah.
 */
export function TableBusyOverlay({ show, label = "Memuat data..." }: { show: boolean; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  const [pillTop, setPillTop] = useState<number | null>(null);

  useLayoutEffect(() => {
    if (!show) return;
    const overlay = ref.current;
    const head = overlay?.parentElement?.querySelector("thead");
    setTop(head instanceof HTMLElement ? head.offsetHeight : 0);

    const place = () => {
      if (!overlay) return;
      const rect = overlay.getBoundingClientRect();
      const visibleTop = Math.max(rect.top, 0);
      const visibleBottom = Math.min(rect.bottom, window.innerHeight);
      // Tabel sama sekali tidak terlihat -> biarkan di tengah lapisan.
      setPillTop(visibleBottom > visibleTop ? (visibleTop + visibleBottom) / 2 - rect.top : null);
    };
    place();
    window.addEventListener("scroll", place, { passive: true, capture: true });
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, { capture: true });
      window.removeEventListener("resize", place);
    };
    // `top` ikut supaya posisi tanda dihitung ulang setelah lapisan digeser ke bawah judul kolom.
  }, [show, top]);

  if (!show) return null;

  return (
    <div
      ref={ref}
      role="status"
      aria-live="polite"
      className="absolute inset-x-0 bottom-0 z-30 min-h-24 rounded-b-lg bg-surface/60 backdrop-blur-[2px]"
      style={{ top }}
    >
      <div
        className="absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 typo-label-m whitespace-nowrap text-fg-secondary shadow-sm"
        style={{ top: pillTop ?? "50%" }}
      >
        <Spinner />
        {label}
      </div>
    </div>
  );
}
