"use client";

import type { ReactNode } from "react";
import { Badge } from "@mestakara/ui/badge";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@mestakara/ui/hover-card";
import { cn } from "cn";

import type { PreviewCell, PreviewRow } from "../domain/fingerprint-conversion";
import {
  CELL_LEGEND,
  CELL_SOURCE_LABEL,
  OUTSIDE_FILE_HINT,
  cellToneOf,
  formatShortDay,
  formatTime,
  weekdayShort,
  type CellTone,
} from "../domain/fingerprint-rules";
import { formatOptionalPositionTitle } from "@/features/jabatan";

/** Warna sel per jenis tampilan (token tema @mestakara/ui). */
const TONE_CLASS: Record<CellTone, string> = {
  work: "bg-success-subtle text-fg-success",
  mobile: "bg-info-subtle text-fg-info",
  conflict: "border border-dashed border-warning bg-surface text-fg-warning",
  off: "bg-muted text-fg-tertiary",
  empty: "bg-surface text-fg-tertiary",
  check: "bg-warning-subtle text-fg-warning",
  outside: "bg-muted/40 text-fg-disabled",
};

/** Kelas sel tetap (sticky) di sisi kiri saat tabel digeser ke samping. */
const STICKY = "sticky z-10 bg-surface";

interface AttendanceGridProps {
  dates: string[];
  rows: PreviewRow[];
  /** Nomor baris pertama (halaman ke-2 mulai dari 9, dst.) */
  startNumber: number;
  /** Tampilkan jam scan di bawah kode */
  showTimes: boolean;
  onShowEmployee: (row: PreviewRow) => void;
}

/**
 * GRID PRATINJAU DAFTAR HADIR (karyawan × tanggal), susunan sama dengan template Daftar Hadir:
 *
 *   No | Karyawan ▸ (tetap)  | Jabatan        | 1 Kam | 2 Jum | 3 Sab | ... | 31 | K  | L | I/S
 *   1  | Siti Rahmawati      | Ticketing ...  |  K    |  K    |       | ... |    | 22 | 2 | 0
 *      | No. Reg 1288        |                |       |  K•   | [S]   |
 *
 * Kolom No & Karyawan tetap terlihat saat tabel digeser ke samping. Arahkan kursor ke sel = jam scan;
 * klik nama = kalender jam scan (ScanCalendarSheet).
 * Tanggal di luar rentang file (sel outside_file) diberi warna abu-abu, kolomnya juga, dengan tooltip.
 */
export function AttendanceGrid({ dates, rows, startNumber, showTimes, onShowEmployee }: AttendanceGridProps) {
  // Kolom tanggal di luar rentang file: semua sel di kolom itu bertanda outside_file (berlaku untuk semua karyawan).
  const outsideDates = new Set(rows[0]?.cells.filter((cell) => cell.flag === "outside_file").map((cell) => cell.date) ?? []);
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-max min-w-full border-collapse typo-body-s">
        <thead className="bg-subtle">
          <tr>
            <th className={cn(STICKY, "left-0 w-10 bg-subtle px-2 py-2 text-left typo-label-m")}>No</th>
            <th className={cn(STICKY, "left-10 w-52 min-w-52 border-r border-border bg-subtle px-2 py-2 text-left typo-label-m")}>
              Karyawan
            </th>
            <th className="min-w-40 px-2 py-2 text-left typo-label-m">Jabatan</th>
            {dates.map((date) => (
              <th
                key={date}
                title={outsideDates.has(date) ? OUTSIDE_FILE_HINT : undefined}
                className={cn("px-0.5 py-1 text-center", showTimes ? "min-w-14" : "min-w-8", outsideDates.has(date) && "bg-muted text-fg-disabled")}
              >
                <span className="block typo-label-m">{Number(date.slice(8))}</span>
                <span className="block text-[10px] font-normal text-fg-tertiary">{weekdayShort(date)}</span>
              </th>
            ))}
            <th className="min-w-10 px-2 py-2 text-center typo-label-m">K</th>
            <th className="min-w-9 px-2 py-2 text-center typo-label-m">L</th>
            <th className="min-w-10 px-2 py-2 text-center typo-label-m">I/S</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.employee.id} className="border-t border-border">
              <td className={cn(STICKY, "left-0 px-2 py-1.5 text-fg-secondary")}>{startNumber + index}</td>
              <td className={cn(STICKY, "left-10 border-r border-border px-2 py-1.5")}>
                <button
                  type="button"
                  onClick={() => onShowEmployee(row)}
                  className="flex flex-col text-left hover:underline"
                  title="Lihat jam scan per tanggal"
                >
                  <span className="typo-label-m text-fg-heading">{row.employee.name}</span>
                  <span className="text-fg-tertiary">No. Reg {row.employee.registration_number}</span>
                </button>
              </td>
              <td className="px-2 py-1.5 text-fg-secondary">{formatOptionalPositionTitle(row.employee.position_name, row.employee.position_description) ?? "-"}</td>
              {row.cells.map((cell) => (
                <td key={cell.date} className={cn("px-0.5 py-1", cell.flag === "outside_file" && "bg-muted/40")}>
                  <GridCell cell={cell} employeeName={row.employee.name} registration={row.employee.registration_number} showTimes={showTimes} />
                </td>
              ))}
              <td className="px-2 text-center typo-label-m text-fg-success">{row.totals.k}</td>
              <td className="px-2 text-center">{row.totals.l}</td>
              <td className="px-2 text-center">{row.totals.i_s}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Kotak kode satu sel (juga dipakai legenda & kalender). */
export function CellBox({ cell, showTimes = false, className }: { cell: PreviewCell; showTimes?: boolean; className?: string }) {
  const tone = cellToneOf(cell);
  const times = [...cell.scans.map(formatTime), ...cell.carried_scans.map((time) => `${formatTime(time)}⁺¹`)];
  return (
    <span
      className={cn(
        "flex flex-col items-center justify-center rounded px-0.5 text-center",
        showTimes ? "min-h-10" : "h-6",
        TONE_CLASS[tone],
        className,
      )}
    >
      <span className="text-xs font-bold">
        {cell.code ?? ""}
        {tone === "mobile" && "•"}
        {tone === "check" && "?"}
      </span>
      {showTimes && times.length > 0 && (
        <span className="text-[9px] leading-tight text-fg-secondary">
          {times.join(" ")}
        </span>
      )}
    </span>
  );
}

/** Sel grid + popover jam scan saat kursor diarahkan. Sel kosong tanpa scan tidak punya popover. */
function GridCell({
  cell,
  employeeName,
  registration,
  showTimes,
}: {
  cell: PreviewCell;
  employeeName: string;
  registration: string;
  showTimes: boolean;
}) {
  // Di luar rentang file tanpa isi: cukup tooltip bawaan (popover kosong tidak berguna).
  if (cell.flag === "outside_file" && cell.code === null) {
    return (
      <span title={OUTSIDE_FILE_HINT} className="block cursor-default">
        <CellBox cell={cell} showTimes={showTimes} />
      </span>
    );
  }
  const hasInfo = cell.code !== null || cell.scans.length > 0 || cell.carried_scans.length > 0;
  if (!hasInfo) return <CellBox cell={cell} showTimes={showTimes} />;

  return (
    <HoverCard openDelay={150} closeDelay={50}>
      <HoverCardTrigger asChild>
        <span tabIndex={0} className="block cursor-default">
          <CellBox cell={cell} showTimes={showTimes} />
        </span>
      </HoverCardTrigger>
      <HoverCardContent className="w-64">
        <CellDetail cell={cell} employeeName={employeeName} registration={registration} />
      </HoverCardContent>
    </HoverCard>
  );
}

/**
 * Isi popover jam scan:
 *
 *   Sabtu, 3 Okt 2026
 *   Ahmad Fauzi · No. Reg 1342
 *   ──────────────
 *   Jam scan   09.13 · 18.57
 *   Hasil      [K]
 *   Sumber     Finger Print
 */
export function CellDetail({ cell, employeeName, registration }: { cell: PreviewCell; employeeName: string; registration: string }) {
  const tone = cellToneOf(cell);
  return (
    <div className="flex flex-col gap-2 typo-body-s">
      <div>
        <p className="typo-label-m text-fg-heading">{formatShortDay(cell.date)}</p>
        <p className="text-fg-secondary">
          {employeeName} · No. Reg {registration}
        </p>
      </div>
      <dl className="flex flex-col gap-1.5 border-t border-border pt-2">
        <Row label="Jam scan" value={cell.scans.length ? cell.scans.map(formatTime).join(" · ") : "-"} />
        {cell.carried_scans.length > 0 && (
          <Row label="Pulang (hari berikutnya)" value={`${cell.carried_scans.map(formatTime).join(" · ")}⁺¹`} />
        )}
        <Row
          label="Hasil"
          value={
            cell.code ? (
              <Badge
                variant={tone === "conflict" ? "warning" : tone === "mobile" ? "info" : tone === "off" || tone === "outside" ? "neutral" : "success"}
              >
                {cell.code}
              </Badge>
            ) : (
              "Kosong"
            )
          }
        />
        <Row
          label="Sumber"
          value={
            cell.code === "L" && cell.source === "finger_print"
              ? "Jadwal Kerja (libur)"
              : cell.source
                ? (CELL_SOURCE_LABEL[cell.source] ?? cell.source)
                : "-"
          }
        />
      </dl>
      {tone === "outside" && <p className="text-fg-tertiary">{OUTSIDE_FILE_HINT}. Isi yang sudah tersimpan ditampilkan apa adanya.</p>}
      {tone === "conflict" && (
        <p className="text-fg-warning">
          Mengganti kode dari pengajuan, mobile, atau koreksi manual. Data lama disimpan sebagai referensi.
        </p>
      )}
      {tone === "check" && (
        <p className="text-fg-warning">
          Scan dini hari, tetapi hari sebelumnya tidak berjadwal shift malam. Tetap dihitung K di tanggal ini; periksa Jadwal
          Kerja bila ini sebenarnya pulang shift malam.
        </p>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-fg-tertiary">{label}</dt>
      <dd className="text-right typo-label-m text-fg-primary">{value}</dd>
    </div>
  );
}

/** Legenda warna sel di bawah grid. */
export function GridLegend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {CELL_LEGEND.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5 typo-body-s text-fg-secondary">
          <span className={cn("flex size-6 items-center justify-center rounded text-xs font-bold", TONE_CLASS[item.tone])}>
            {item.code}
            {item.tone === "mobile" && "•"}
            {item.tone === "check" && "?"}
          </span>
          {item.label}
        </span>
      ))}
      <span className="flex items-center gap-1.5 typo-body-s text-fg-secondary">⁺¹ = scan dini hari dihitung sebagai pulang hari sebelumnya</span>
    </div>
  );
}
