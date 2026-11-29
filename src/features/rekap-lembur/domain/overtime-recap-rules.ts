/**
 * ATURAN TAMPILAN REKAP LEMBUR (tanpa React).
 *
 *   payrollLabel({ payroll_status: "not_included", payroll_period: "2026-11" }) -> "November 2026 · Draf"
 *   datesLabel(["2026-11-07", "2026-11-14"])                                 -> "7, 14 Nov"
 */
import { MONTH_NAMES } from "@/lib/date";

import type { OvertimeRecapItem, RecapPayrollStatus } from "./overtime-recap";

export const RECAP_PER_PAGE = 10;

/** Urutan bawaan: total biaya tertinggi (desain). */
export const DEFAULT_RECAP_SORT = "-total_cost";

export const RECAP_SORT_OPTIONS = [
  { value: "-total_cost", label: "Total Biaya tertinggi" },
  { value: "-approved_minutes", label: "Jam Disetujui terbanyak" },
  { value: "-overtime_count", label: "Jumlah Lembur terbanyak" },
  { value: "employee", label: "Nama Karyawan (A–Z)" },
];

export const PAYROLL_STATUS_OPTIONS: { value: RecapPayrollStatus; label: string; tone: "warning" | "success" | "neutral" }[] = [
  { value: "not_included", label: "Draf", tone: "warning" },
  { value: "included", label: "Masuk", tone: "success" },
  { value: "locked", label: "Dikunci", tone: "neutral" },
];

/** "2026-11" -> "November 2026". */
export function periodName(period: string): string {
  return `${MONTH_NAMES[Number(period.slice(5, 7)) - 1]} ${period.slice(0, 4)}`;
}

/** Label kolom Daftar Upah: "November 2026 · Draf". Tanpa periode dari server -> bulan tanggal lembur terakhir. */
export function payrollLabel(item: Pick<OvertimeRecapItem, "payroll_status" | "payroll_period" | "overtime_dates">): { label: string; tone: "warning" | "success" | "neutral" } {
  const option = PAYROLL_STATUS_OPTIONS.find((status) => status.value === item.payroll_status) ?? PAYROLL_STATUS_OPTIONS[0];
  const period = item.payroll_period ?? item.overtime_dates.at(-1)?.slice(0, 7) ?? null;
  return { label: period ? `${periodName(period)} · ${option.label}` : option.label, tone: option.tone };
}

/**
 * Tanggal lembur ringkas: ["2026-11-07","2026-11-14"] -> "7, 14 Nov";
 * beda bulan -> "30 Okt, 2 Nov".
 */
export function datesLabel(dates: string[]): string {
  const months = new Set(dates.map((date) => date.slice(0, 7)));
  const month = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { month: "short" });
  if (months.size <= 1) {
    return dates.length ? `${dates.map((date) => Number(date.slice(8, 10))).join(", ")} ${month(dates[0])}` : "-";
  }
  return dates.map((date) => `${Number(date.slice(8, 10))} ${month(date)}`).join(", ");
}

/** Hari terakhir yang sudah lewat dari rentang minggu ("berjalan" bila minggu ini). */
export function isRunningWeek(weekEnd: string, today: string): boolean {
  return weekEnd >= today;
}
