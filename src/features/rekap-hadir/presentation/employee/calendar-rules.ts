/**
 * ATURAN TAMPILAN KALENDER KEHADIRAN (tanpa React).
 *
 *   calendarCells("2026-11", days) -> 35/42 sel Senin–Minggu; sel di luar bulan hanya berisi nomor tanggal
 */
import type { CalendarDay, CalendarDayStatus } from "../../domain/employee-attendance";

/** Warna sel + keterangan kecil per status. */
export const CALENDAR_STATUS_STYLE: Record<CalendarDayStatus, { cell: string; note?: string; noteClass?: string }> = {
  present: { cell: "border-success-subtle bg-success-subtle/60" },
  late: { cell: "border-warning-subtle bg-warning-subtle/60", note: "Terlambat", noteClass: "text-fg-warning" },
  outside_area: { cell: "border-danger-subtle bg-danger-subtle/60", note: "Di luar area", noteClass: "text-fg-danger" },
  permit: { cell: "border-info-subtle bg-info-subtle/60", note: "Izin", noteClass: "text-fg-info" },
  sick: { cell: "border-info-subtle bg-info-subtle/60", note: "Sakit", noteClass: "text-fg-info" },
  leave: { cell: "border-info-subtle bg-info-subtle/60", note: "Cuti", noteClass: "text-fg-info" },
  holiday: { cell: "border-border bg-subtle", note: "Hari libur", noteClass: "text-fg-tertiary" },
  off: { cell: "border-border bg-subtle" },
  absent: { cell: "border-danger-subtle bg-surface", note: "Tidak hadir", noteClass: "text-fg-danger" },
  upcoming: { cell: "border-border bg-surface", note: "Belum berlangsung", noteClass: "text-fg-tertiary" },
};

/** Sel yang bisa diklik: ada absen / kode hari itu (bukan tanggal yang belum berlangsung atau libur tanpa absen). */
export function isOpenableDay(day: CalendarDay): boolean {
  if (day.status === "upcoming") return day.is_today && day.clock_in !== null;
  if (day.status === "off" || day.status === "holiday") return day.clock_in !== null;
  return true;
}

export interface CalendarCell {
  key: string;
  /** Hari di bulan ini; null = tanggal bulan sebelumnya / berikutnya */
  day: CalendarDay | null;
  /** Nomor tanggal untuk sel di luar bulan */
  label: string;
}

/** Susun sel kalender Senin–Minggu untuk bulan "YYYY-MM". */
export function calendarCells(month: string, days: CalendarDay[]): CalendarCell[] {
  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1;
  const first = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const leading = (first.getDay() + 6) % 7; // Senin = 0
  const byDate = new Map(days.map((day) => [day.date, day]));
  const cells: CalendarCell[] = [];

  const previousMonthDays = new Date(year, monthIndex, 0).getDate();
  for (let index = leading; index > 0; index--) {
    cells.push({ key: `prev-${index}`, day: null, label: String(previousMonthDays - index + 1) });
  }
  for (let date = 1; date <= daysInMonth; date++) {
    const text = `${month}-${String(date).padStart(2, "0")}`;
    const day = byDate.get(text) ?? { date: text, status: "upcoming" as const, code: null, clock_in: null, clock_out: null, is_today: false };
    cells.push({ key: text, day, label: String(date) });
  }
  let next = 1;
  while (cells.length % 7 !== 0) {
    cells.push({ key: `next-${next}`, day: null, label: String(next) });
    next++;
  }
  return cells;
}
