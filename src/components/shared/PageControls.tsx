"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@mestakara/ui/button";

/**
 * NAVIGASI HALAMAN untuk daftar yang dihalamankan SERVER (mis. Log Audit, Absen Bertanda):
 *
 *   21–45 dari 312 catatan                 ‹ Sebelumnya  Halaman 2 / 13  Berikutnya ›
 */
export function PageControls({
  page,
  lastPage,
  perPage,
  total,
  loading,
  onChange,
  unit = "catatan",
}: {
  page: number;
  lastPage: number;
  perPage: number;
  total: number;
  loading: boolean;
  onChange: (page: number) => void;
  /** Satuan baris, mis. "absen" */
  unit?: string;
}) {
  const firstRow = total === 0 ? 0 : (page - 1) * perPage + 1;
  const lastRow = Math.min(page * perPage, total);

  return (
    <div className="flex flex-col items-center justify-between gap-3 typo-body-s text-fg-secondary md:flex-row">
      <span>{total === 0 ? `Tidak ada ${unit}` : `${firstRow}–${lastRow} dari ${total} ${unit}`}</span>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={loading || page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft />
          Sebelumnya
        </Button>
        <span>
          Halaman {page} / {Math.max(1, lastPage)}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading || page >= lastPage}
          onClick={() => onChange(page + 1)}
        >
          Berikutnya
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
