"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { Spinner } from "@mestakara/ui/spinner";
import { cn } from "cn";

import { MonthPicker } from "@/components/shared/MonthPicker";
import { PageError } from "@/components/shared/PageState";
import type { DataPeriod } from "@/lib/period-rules";

import { displayTime } from "../../domain/attendance-record-rules";
import type { AttendanceCalendar, CalendarDay, CalendarDayStatus } from "../../domain/employee-attendance";
import { CALENDAR_STATUS_STYLE, calendarCells, isOpenableDay } from "./calendar-rules";

interface AttendanceCalendarCardProps {
  period: DataPeriod;
  onPeriodChange: (period: DataPeriod) => void;
  calendar: AttendanceCalendar | null;
  loading: boolean;
  error: string | null;
  /** Klik sel tanggal yang punya data -> pop up Detail Absen */
  onOpenDay: (day: CalendarDay) => void;
}

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

/** Urutan & label ringkasan di atas kalender. */
const LEGEND: { status: CalendarDayStatus; label: string }[] = [
  { status: "present", label: "Hadir" },
  { status: "late", label: "Terlambat" },
  { status: "outside_area", label: "Di luar area" },
  { status: "sick", label: "Izin / Sakit / Cuti" },
  { status: "absent", label: "Tidak hadir" },
  { status: "off", label: "Libur" },
  { status: "upcoming", label: "Belum berlangsung" },
];

/**
 * KALENDER KEHADIRAN satu bulan (desain v2):
 *
 *   Kalender Kehadiran                                   [‹] [November ▾] [2026 ▾] [›]
 *   Hadir 18 hari  Terlambat 2 kali  Di luar area 1 absen  Izin/Sakit/Cuti 1 hari  Libur 4 hari  Belum berlangsung 7 hari
 *     Sen    Sel    Rab    Kam    Jum    Sab    Min
 *   [ 2 K] [ 3 K] ...                            [ 8 L]
 *   05.55–14.02 / Di luar area / Sakit / Belum berlangsung     (hari ini bergaris tepi tebal)
 *   □ Hadir □ Terlambat □ Di luar area □ Izin/Sakit/Cuti □ Libur □ Belum berlangsung   Klik tanggal untuk melihat detail absen
 */
export function AttendanceCalendarCard({ period, onPeriodChange, calendar, loading, error, onOpenDay }: AttendanceCalendarCardProps) {
  const days = calendar?.days ?? [];
  const count = (statuses: CalendarDayStatus[]) => days.filter((day) => statuses.includes(day.status)).length;
  const summary = calendar?.summary;
  const totals: { label: string; value: string; className: string }[] = summary
    ? [
        { label: "Hadir", value: `${summary.present} hari`, className: "text-fg-success" },
        { label: "Terlambat", value: `${summary.late} kali`, className: "text-fg-warning" },
        { label: "Di luar area", value: `${summary.outside_area} absen`, className: "text-fg-danger" },
        { label: "Izin / Sakit / Cuti", value: `${summary.permit_sick_leave} hari`, className: "text-fg-info" },
        { label: "Tidak hadir", value: `${summary.absent} hari`, className: "text-fg-danger" },
        { label: "Libur", value: `${count(["off", "holiday"])} hari`, className: "text-fg-secondary" },
        { label: "Belum berlangsung", value: `${count(["upcoming"])} hari`, className: "text-fg-secondary" },
      ]
    : [];

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            Kalender Kehadiran {loading && <Spinner className="size-4 text-fg-tertiary" />}
          </CardTitle>
          <CardDescription>Tampilan per bulan. Pilih bulan untuk melihat kehadiran setiap tanggal.</CardDescription>
        </div>
        <MonthPicker value={period} onChange={onPeriodChange} firstYear={new Date().getFullYear() - 2} />
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {error && <PageError message={error} />}
        {calendar && !calendar.has_attendance_feature && (
          <p className="rounded-lg border border-dashed border-border p-6 text-center typo-body-s text-fg-tertiary">
            Karyawan ini tidak absen lewat aplikasi (bukan karyawan berupah harian), jadi kalender kehadiran tidak tersedia.
          </p>
        )}

        {calendar?.has_attendance_feature && (
          <>
            <p className="flex flex-wrap gap-x-5 gap-y-1 typo-body-s text-fg-tertiary">
              {totals.map((item) => (
                <span key={item.label}>
                  {item.label} <span className={cn("typo-label-m", item.className)}>{item.value}</span>
                </span>
              ))}
            </p>

            <div className="overflow-x-auto">
              <div className="grid min-w-[44rem] grid-cols-7 gap-2">
                {WEEKDAYS.map((name) => (
                  <div key={name} className={cn("pb-1 text-center typo-body-s", name === "Min" ? "text-fg-danger" : "text-fg-tertiary")}>
                    {name}
                  </div>
                ))}
                {calendarCells(calendar.month, days).map((cell) =>
                  cell.day ? (
                    <DayCell key={cell.key} day={cell.day} onOpen={onOpenDay} />
                  ) : (
                    <div key={cell.key} className="min-h-20 rounded-lg border border-border p-2 typo-body-s text-fg-disabled">
                      {cell.label}
                    </div>
                  ),
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 typo-body-s text-fg-secondary">
              {LEGEND.map((item) => (
                <span key={item.status} className="flex items-center gap-1.5">
                  <span className={cn("size-3 rounded-sm border", CALENDAR_STATUS_STYLE[item.status].cell)} />
                  {item.label}
                </span>
              ))}
              <span className="ml-auto text-fg-tertiary">Klik tanggal untuk melihat detail absen</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DayCell({ day, onOpen }: { day: CalendarDay; onOpen: (day: CalendarDay) => void }) {
  const style = CALENDAR_STATUS_STYLE[day.status];
  const openable = isOpenableDay(day);
  const dayNumber = Number(day.date.slice(8, 10));
  const times = day.clock_in
    ? `${displayTime(day.clock_in)}–${day.clock_out ? displayTime(day.clock_out) : ""}`
    : day.clock_out
      ? `Pulang ${displayTime(day.clock_out)}`
      : null;
  const content = (
    <>
      <span className="flex items-start justify-between gap-1">
        <span className="typo-label-m text-fg-heading">{dayNumber}</span>
        {day.code && day.status !== "upcoming" && (
          <span className="rounded border border-border bg-surface px-1 typo-label-s text-fg-secondary">{day.code}</span>
        )}
      </span>
      {times && <span className="typo-body-s text-fg-secondary">{times}</span>}
      {(day.is_today && day.status === "upcoming") || style.note ? (
        <span className={cn("typo-body-s", style.noteClass)}>{day.is_today ? "Hari ini" : style.note}</span>
      ) : null}
    </>
  );
  const className = cn(
    "flex min-h-20 flex-col gap-0.5 rounded-lg border p-2 text-left",
    style.cell,
    day.is_today && "border-2 border-fg-brand",
    openable && "cursor-pointer transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-fg-brand",
  );

  return openable ? (
    <button type="button" className={className} onClick={() => onOpen(day)} aria-label={`Detail absen ${day.date}`}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}
