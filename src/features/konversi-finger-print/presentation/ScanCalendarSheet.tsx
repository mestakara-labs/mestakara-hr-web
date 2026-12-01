"use client";

import { Badge } from "@mestakara/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@mestakara/ui/sheet";
import { cn } from "cn";

import { isoWeekday } from "@/lib/date";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import type { PreviewRow } from "../domain/fingerprint-conversion";
import { OUTSIDE_FILE_HINT, cellToneOf, formatPeriod, formatTime } from "../domain/fingerprint-rules";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const TONE_CLASS = {
  work: "bg-success-subtle",
  mobile: "bg-info-subtle",
  conflict: "border-dashed border-warning bg-surface",
  off: "bg-muted",
  empty: "bg-surface",
  check: "bg-warning-subtle",
  outside: "bg-muted/40 opacity-70",
} as const;

interface ScanCalendarSheetProps {
  row: PreviewRow | null;
  /** Periode konversi, "YYYY-MM" */
  period: string;
  onClose: () => void;
}

/**
 * Panel samping JAM SCAN satu karyawan (klik nama di pratinjau):
 *
 *   Jam Scan Ahmad Fauzi
 *   ID Mesin 1342 · No. Reg 1342 · Operator Wahana · Oktober 2026
 *   [24 hari K] [1 scan dini hari]
 *   Sen   Sel   Rab   Kam   Jum   Sab   Min
 *                    ┌1  K┐┌2  K┐┌3  K┐┌4   ┐
 *                    │13.58││13.09││09.13││    │
 *                    │23.19││23.13││18.57││    │
 *   Scan 00.00 dipindah ke hari sebelumnya ditandai ⁺¹.
 */
export function ScanCalendarSheet({ row, period, onClose }: ScanCalendarSheetProps) {
  return (
    <Sheet open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        {row && <CalendarContent row={row} period={period} />}
      </SheetContent>
    </Sheet>
  );
}

function CalendarContent({ row, period }: { row: PreviewRow; period: string }) {
  const { employee, cells } = row;
  const positionLabel = formatOptionalPositionTitle(employee.position_name, employee.position_description);
  // Kotak kosong sebelum tanggal 1 supaya tanggal 1 jatuh di kolom harinya (minggu mulai Senin).
  const leading = cells.length ? isoWeekday(cells[0].date) - 1 : 0;
  const carriedCount = cells.reduce((sum, cell) => sum + cell.carried_scans.length, 0);

  return (
    <>
      <SheetHeader>
        <SheetTitle>Jam Scan {employee.name}</SheetTitle>
        <SheetDescription>
          ID Mesin {row.machine_id} · No. Reg {employee.registration_number}
          {positionLabel && ` · ${positionLabel}`} · {formatPeriod(period)}
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-4 px-4 pb-6">
        <div className="flex flex-wrap gap-2">
          <Badge variant="success">{row.totals.k} hari K</Badge>
          {carriedCount > 0 && <Badge variant="info">{carriedCount} scan dini hari</Badge>}
          {row.totals.i_s > 0 && <Badge variant="warning">{row.totals.i_s} I/S</Badge>}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAYS.map((day) => (
            <span key={day} className="text-center typo-body-s text-fg-tertiary">
              {day}
            </span>
          ))}
          {Array.from({ length: leading }, (_, index) => (
            <span key={`kosong-${index}`} />
          ))}
          {cells.map((cell) => {
            const tone = cellToneOf(cell);
            return (
              <div
                key={cell.date}
                title={tone === "outside" ? OUTSIDE_FILE_HINT : undefined}
                className={cn("flex min-h-16 flex-col gap-0.5 rounded-lg border border-border p-1", TONE_CLASS[tone])}
              >
                <span className="flex justify-between text-[10px] text-fg-tertiary">
                  {Number(cell.date.slice(8))}
                  <span className="font-bold text-fg-primary">
                    {cell.code ?? ""}
                    {tone === "mobile" && "•"}
                    {tone === "check" && "?"}
                  </span>
                </span>
                {cell.scans.map((time) => (
                  <span key={`s-${time}`} className="text-[10px] leading-tight text-fg-secondary tabular-nums">
                    {formatTime(time)}
                  </span>
                ))}
                {cell.carried_scans.map((time) => (
                  <span key={`c-${time}`} className="text-[10px] leading-tight text-fg-info tabular-nums">
                    {formatTime(time)}⁺¹
                  </span>
                ))}
              </div>
            );
          })}
        </div>

        <p className="typo-body-s text-fg-secondary">
          Jam bertanda ⁺¹ adalah scan dini hari pada tanggal berikutnya yang dihitung sebagai jam pulang shift malam hari itu.
          Warna: hijau = K dari mesin, biru = sudah dari aplikasi mobile, garis oranye = mengganti data lain (data lama jadi referensi), abu-abu =
          libur jadwal, abu-abu pudar = di luar rentang file (tidak diubah).
        </p>
      </div>
    </>
  );
}
