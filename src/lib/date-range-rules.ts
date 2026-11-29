/**
 * ATURAN RENTANG TANGGAL untuk filter periode (desain v2), dipakai browser & mock.
 *
 *   currentMonthRange(22 Nov 2026)            -> { from: "2026-11-01", to: "2026-11-22" }
 *   normalizeDateRange({ from: "2026-11-20", to: "2026-11-03" }) -> { from: "2026-11-03", to: "2026-11-20" }
 *   toDateRangeParams(range)                  -> { date_from: "2026-11-01", date_to: "2026-11-22" }
 *   dateRangeLabel(range)                     -> "1 – 22 November 2026"
 *
 * Tanggal ditulis "YYYY-MM-DD" seperti tanggal lain di aplikasi ini (lihat lib/date.ts).
 */
import { formatDate, parseDate, toDateText } from "./date";

/** Rentang tanggal, dua-duanya ikut dihitung. */
export interface DateRange {
  /** Tanggal awal, "YYYY-MM-DD" */
  from: string;
  /** Tanggal akhir, "YYYY-MM-DD" */
  to: string;
}

/** Bulan berjalan: tanggal 1 sampai hari ini (bawaan semua filter periode). */
export function currentMonthRange(today: Date = new Date()): DateRange {
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  return { from: toDateText(firstDay), to: toDateText(today) };
}

/** Minggu berjalan: Senin minggu ini sampai hari ini (bawaan tab Mood & Curhat). */
export function currentWeekRange(today: Date = new Date()): DateRange {
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  return { from: toDateText(monday), to: toDateText(today) };
}

/** Satu bulan penuh, mis. untuk kalender: { from: "2026-11-01", to: "2026-11-30" }. */
export function monthRange(year: number, month: number): DateRange {
  const lastDay = new Date(year, month, 0);
  return { from: toDateText(new Date(year, month - 1, 1)), to: toDateText(lastDay) };
}

/** Rapikan rentang: kalau tanggal awal setelah tanggal akhir, keduanya ditukar. */
export function normalizeDateRange(range: DateRange): DateRange {
  return range.from <= range.to ? range : { from: range.to, to: range.from };
}

/** Apakah rentang ini sama dengan bulan berjalan (tombol "Bulan Ini" tidak perlu aktif)? */
export function isCurrentMonthRange(range: DateRange, today: Date = new Date()): boolean {
  const current = currentMonthRange(today);
  return range.from === current.from && range.to === current.to;
}

/** Parameter query untuk server: `?date_from=...&date_to=...`. */
export function toDateRangeParams(range: DateRange): { date_from: string; date_to: string } {
  return { date_from: range.from, date_to: range.to };
}

/** Banyak hari di rentang ini, termasuk tanggal awal & akhir. */
export function dateRangeDays(range: DateRange): number {
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  return Math.round((parseDate(range.to).getTime() - parseDate(range.from).getTime()) / millisecondsPerDay) + 1;
}

/**
 * Rentang untuk dibaca orang:
 *   bulan & tahun sama -> "1 – 22 November 2026"
 *   tahun sama         -> "28 Oktober – 22 November 2026"
 *   beda tahun         -> "28 Desember 2025 – 5 Januari 2026"
 */
export function dateRangeLabel(range: DateRange): string {
  const from = parseDate(range.from);
  const to = parseDate(range.to);
  if (range.from === range.to) return formatDate(range.from);

  if (from.getFullYear() === to.getFullYear()) {
    const fromText =
      from.getMonth() === to.getMonth()
        ? String(from.getDate())
        : from.toLocaleDateString("id-ID", { day: "numeric", month: "long" });
    return `${fromText} – ${formatDate(range.to)}`;
  }
  return `${formatDate(range.from)} – ${formatDate(range.to)}`;
}
