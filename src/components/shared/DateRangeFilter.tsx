"use client";

import type { ReactNode } from "react";
import { CalendarDays, RotateCcw } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { Spinner } from "@mestakara/ui/spinner";

import { currentMonthRange, normalizeDateRange, type DateRange } from "@/lib/date-range-rules";

import { DatePicker } from "./DatePicker";

interface DateRangeFilterProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  /** Saringan lain di baris yang sama, mis. pilihan subunit & regu */
  children?: ReactNode;
  /** Keterangan di bawah baris filter, mis. "Periode berlaku untuk ringkasan dan tabel di bawah." */
  note?: ReactNode;
  /** true selama data periode baru sedang dimuat (keterangan diganti "Memuat data...") */
  loading?: boolean;
  /** Tanggal setelah hari ini tidak bisa dipilih (bawaan: ya, karena data rekap belum ada) */
  disableFuture?: boolean;
  /** Tahun paling awal di kalender */
  fromYear?: number;
  /** Tombol kembali ke rentang bawaan; bawaan "Bulan Ini" (tanggal 1 s.d. hari ini), mis. "Minggu Ini" di tab Mood */
  reset?: { label: string; range: () => DateRange };
  /** true = tanpa bingkai kartu, untuk diletakkan di dalam kartu lain (mis. Daftar Kehadiran) */
  embedded?: boolean;
}

/**
 * FILTER PERIODE (desain v2) di atas ringkasan & tabel:
 *
 *   ┌─────────────────────────────────────────────────────────────────────────────┐
 *   │ 📅 Periode [1 Nov 2026 📅] – [22 Nov 2026 📅]  [Semua subunit ▾] [Semua regu ▾]  ↺ Bulan Ini │
 *   │ Periode, subunit, dan regu berlaku untuk ringkasan dan tabel di bawah.      │
 *   └─────────────────────────────────────────────────────────────────────────────┘
 *
 * - Tanggal akhir tidak bisa lebih awal dari tanggal awal; kalau tanggal awal digeser melewati
 *   tanggal akhir, keduanya ditukar (normalizeDateRange).
 * - "Bulan Ini" = tanggal 1 sampai hari ini; tombolnya mati kalau rentangnya sudah itu.
 * - Kalender per bulan memakai MonthPicker, bukan komponen ini.
 */
export function DateRangeFilter({
  value,
  onChange,
  children,
  note,
  loading = false,
  disableFuture = true,
  fromYear = 2020,
  reset = { label: "Bulan Ini", range: currentMonthRange },
  embedded = false,
}: DateRangeFilterProps) {
  const resetRange = reset.range();
  function change(next: DateRange) {
    if (!next.from || !next.to) return; // isian tanggal tidak boleh dikosongkan
    onChange(normalizeDateRange(next));
  }

  const content = (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-2 typo-label-m text-fg-brand">
            <CalendarDays className="size-4" />
            Periode
          </span>

          <div className="w-44">
            <DatePicker
              id="period-from"
              value={value.from}
              onChange={(from) => change({ ...value, from })}
              disableFuture={disableFuture}
              fromYear={fromYear}
            />
          </div>
          <span className="text-fg-tertiary" aria-hidden>
            –
          </span>
          <div className="w-44">
            <DatePicker
              id="period-to"
              value={value.to}
              onChange={(to) => change({ ...value, to })}
              disableFuture={disableFuture}
              fromYear={fromYear}
              minDate={value.from}
            />
          </div>

          {children}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="ml-auto"
            disabled={value.from === resetRange.from && value.to === resetRange.to}
            onClick={() => onChange(reset.range())}
          >
            <RotateCcw />
            {reset.label}
          </Button>
        </div>

        {(note || loading) && (
          <p className="flex items-center gap-2 typo-body-s text-fg-tertiary">
            {loading && <Spinner />}
            {loading ? "Memuat data periode..." : note}
          </p>
        )}
      </div>
  );

  if (embedded) return content;
  return (
    <Card>
      <CardContent>{content}</CardContent>
    </Card>
  );
}
