/**
 * FORMAT TAMPILAN RIWAYAT UPAH (tanpa React).
 *
 *   rupiah(2906700)       -> "Rp2.906.700"      number(1710000) -> "1.710.000"
 *   millions(2830000)     -> "2,83 jt"           monthName("2026-11") -> "November 2026"
 */
import { MONTH_NAMES } from "@/lib/date";

export const rupiah = (amount: number | null | undefined) => (amount == null ? "-" : `Rp${amount.toLocaleString("id-ID")}`);

/** Angka tanpa "Rp" untuk sel tabel; 0 / null -> "-". */
export const number = (amount: number | null | undefined) => (amount == null || amount === 0 ? "-" : amount.toLocaleString("id-ID"));

/** "2,83 jt" untuk label di atas batang grafik. */
export function millions(amount: number | null | undefined): string {
  if (amount == null) return "-";
  return `${(Math.round((amount / 1_000_000) * 100) / 100).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} jt`;
}

export const monthName = (period: string) => `${MONTH_NAMES[Number(period.slice(5, 7)) - 1]} ${period.slice(0, 4)}`;
export const monthShort = (period: string) => MONTH_NAMES[Number(period.slice(5, 7)) - 1].slice(0, 3);

/** "YYYY-MM" geser n bulan. */
export function shiftMonth(period: string, months: number): string {
  const date = new Date(Number(period.slice(0, 4)), Number(period.slice(5, 7)) - 1 + months, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Bulan berjalan "YYYY-MM". */
export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/** 180 menit -> "3 jam"; 150 -> "2,5 jam". */
export const hoursText = (minutes: number | null | undefined) =>
  minutes == null ? "-" : `${(Math.round((minutes / 60) * 10) / 10).toLocaleString("id-ID")} jam`;

/** "harian" / "Harian" -> "Harian". */
export const capitalize = (text: string | null | undefined) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : "-");
