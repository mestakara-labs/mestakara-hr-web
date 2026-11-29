"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";

import { MONTH_NAMES } from "@/lib/date";
import { currentPeriod, periodYearOptions, type DataPeriod } from "@/lib/period-rules";

interface MonthPickerProps {
  value: DataPeriod;
  onChange: (period: DataPeriod) => void;
  /** Tahun paling awal yang bisa dipilih */
  firstYear: number;
  /** Bulan setelah bulan berjalan tidak bisa dipilih (bawaan: tidak, kalender boleh melihat ke depan) */
  disableFuture?: boolean;
}

/**
 * PEMILIH BULAN untuk kalender per bulan (Kalender Kehadiran, Tren Upah):
 *
 *   [‹] [November ▾] [2026 ▾] [›]
 *
 * Panah kiri/kanan = bulan sebelumnya / berikutnya. Untuk rentang tanggal, pakai DateRangeFilter.
 */
export function MonthPicker({ value, onChange, firstYear, disableFuture = false }: MonthPickerProps) {
  const now = currentPeriod();
  const isAfterNow = (period: DataPeriod) =>
    disableFuture && (period.year > now.year || (period.year === now.year && period.month > now.month));

  const previous = shiftMonth(value, -1);
  const next = shiftMonth(value, 1);

  return (
    <div className="flex items-center gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Bulan sebelumnya"
        disabled={previous.year < firstYear}
        onClick={() => onChange(previous)}
      >
        <ChevronLeft />
      </Button>

      <NativeSelect
        aria-label="Bulan"
        value={String(value.month)}
        onChange={(event) => onChange({ ...value, month: Number(event.target.value) })}
        className="w-36"
      >
        {MONTH_NAMES.map((name, index) => (
          <NativeSelectOption key={name} value={String(index + 1)} disabled={isAfterNow({ year: value.year, month: index + 1 })}>
            {name}
          </NativeSelectOption>
        ))}
      </NativeSelect>

      <NativeSelect
        aria-label="Tahun"
        value={String(value.year)}
        onChange={(event) => onChange({ ...value, year: Number(event.target.value) })}
        className="w-28"
      >
        {periodYearOptions(firstYear).map((year) => (
          <NativeSelectOption key={year} value={String(year)}>
            {year}
          </NativeSelectOption>
        ))}
      </NativeSelect>

      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Bulan berikutnya"
        disabled={isAfterNow(next)}
        onClick={() => onChange(next)}
      >
        <ChevronRight />
      </Button>
    </div>
  );
}

/** Geser periode sebanyak `step` bulan, mis. Januari 2026 − 1 = Desember 2025. */
function shiftMonth(period: DataPeriod, step: number): DataPeriod {
  const index = period.year * 12 + (period.month - 1) + step;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}
