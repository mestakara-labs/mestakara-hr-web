import { Clock, ReceiptText, TrendingDown, TrendingUp, Users } from "lucide-react";

import type { StatTone } from "@/components/shared/ProportionBar";
import { SummaryCard, SummaryCardGrid, type SummaryDetail } from "@/components/shared/SummaryCard";
import { hoursLabel, rupiahLabel, signedHoursLabel, signedRupiahLabel } from "@/features/approval-lembur";
import { MONTH_NAMES } from "@/lib/date";

import type { OvertimeRecapSummary } from "../domain/overtime-recap";
import { periodName } from "../domain/overtime-recap-rules";

/** Warna titik/bilah per status karyawan (urutan dari server). */
const STATUS_TONES: StatTone[] = ["success", "info", "warning", "neutral", "accent"];

/** "Karyawan Casual" -> "Casual" */
const shortStatus = (name: string | null) => name?.replace(/^Karyawan\s+/i, "") ?? "Tanpa status";

/** "1 Okt" dari "2026-10-01" */
const shortDay = (date: string) => `${Number(date.slice(8, 10))} ${MONTH_NAMES[Number(date.slice(5, 7)) - 1].slice(0, 3)}`;

/** Selisih bertanda dengan warna: turun = hijau (hemat), naik = oranye. */
function delta(value: number, text: string): SummaryDetail["value"] {
  return <span className={value < 0 ? "text-fg-success" : value > 0 ? "text-fg-warning" : undefined}>{text}</span>;
}

/**
 * 4 KARTU RINGKASAN REKAP LEMBUR (desain v2):
 *
 *   [Total Jam Lembur 46 jam]  [Total Biaya Rp1.134.000]  [Karyawan Lembur 11 orang]  [Dibanding Oktober 2026 −12%]
 *
 * Rincian yang butuh Tambahan D (jam diajukan, per status karyawan, sebaran karyawan, selisih karyawan/jumlah lembur)
 * hilang bila belum dikirim server.
 */
export function RecapSummaryCards({ summary, periodMonth }: { summary: OvertimeRecapSummary; periodMonth: string }) {
  const requested = summary.requested_minutes;
  const cut = requested != null ? summary.total_minutes - requested : null;
  const employees = summary.employees;
  const previous = summary.previous_period;
  const previousMonth = previous.date_from ? periodName(previous.date_from.slice(0, 7)) : "Periode Sebelumnya";
  const byStatus = summary.cost_by_employment_status ?? [];
  const change = previous.change_rate;

  const hourDetails: SummaryDetail[] = [
    ...(requested != null ? [{ label: "Jam Diajukan", value: hoursLabel(requested) }] : []),
    { label: "Jam Disetujui", value: hoursLabel(summary.total_minutes) },
    ...(cut != null ? [{ label: "Dipotong saat Penyesuaian", value: signedHoursLabel(cut), emphasis: cut < 0 ? ("warning" as const) : undefined }] : []),
    { label: "Rata-rata per Karyawan", value: summary.employees_count ? hoursLabel(Math.round(summary.total_minutes / summary.employees_count)) : "-" },
  ];

  const employeeDetails: SummaryDetail[] = employees
    ? [
        { label: "Lembur 1 Kali", value: `${employees.once} orang` },
        { label: "Lembur 2 Kali", value: `${employees.twice} orang` },
        { label: "Lembur 3 Kali atau Lebih", value: `${employees.three_plus} orang` },
        { label: "Lembur Terpanjang", value: hoursLabel(employees.longest_minutes) },
      ]
    : [];

  const compareDetails: SummaryDetail[] = [
    { label: "Jam Lembur", value: delta(summary.total_minutes - previous.total_minutes, signedHoursLabel(summary.total_minutes - previous.total_minutes)) },
    ...(summary.total_cost != null && previous.total_cost != null
      ? [{ label: "Biaya Lembur", value: delta(summary.total_cost - previous.total_cost, signedRupiahLabel(summary.total_cost - previous.total_cost)) }]
      : []),
    ...(previous.employees_count != null
      ? [{ label: "Karyawan Lembur", value: delta(summary.employees_count - previous.employees_count, signed(summary.employees_count - previous.employees_count, "orang")) }]
      : []),
    ...(previous.overtime_count != null && summary.overtime_count != null
      ? [{ label: "Jumlah Lembur", value: delta(summary.overtime_count - previous.overtime_count, signed(summary.overtime_count - previous.overtime_count, "kali")) }]
      : []),
  ];

  return (
    <SummaryCardGrid>
      <SummaryCard
        title="Total Jam Lembur"
        icon={Clock}
        value={(Math.round((summary.total_minutes / 60) * 10) / 10).toLocaleString("id-ID")}
        unit="jam"
        note={requested != null ? `disetujui dari ${hoursLabel(requested)} yang diajukan` : "jam lembur disetujui"}
        bar={requested ? { segments: [{ value: summary.total_minutes, tone: "success" }], total: requested } : undefined}
        details={hourDetails}
      />
      <SummaryCard
        title="Total Biaya Lembur"
        icon={ReceiptText}
        tone="warning"
        value={rupiahLabel(summary.total_cost)}
        note={`masuk komponen lembur Daftar Upah ${periodName(periodMonth)}`}
        bar={byStatus.length ? { segments: byStatus.map((group, index) => ({ value: group.cost ?? 0, tone: STATUS_TONES[index % STATUS_TONES.length], label: shortStatus(group.name) })) } : undefined}
        details={byStatus.map((group, index) => ({ label: shortStatus(group.name), value: rupiahLabel(group.cost), dot: STATUS_TONES[index % STATUS_TONES.length] }))}
      />
      <SummaryCard
        title="Karyawan Lembur"
        icon={Users}
        tone="info"
        value={(summary.employees_count ?? 0).toLocaleString("id-ID")}
        unit="orang"
        note={
          employees
            ? `dari ${employees.active_total} karyawan aktif (${percent(summary.employees_count, employees.active_total)})${summary.overtime_count != null ? ` · ${summary.overtime_count} kali lembur` : ""}`
            : "karyawan dengan lembur disetujui"
        }
        bar={employees ? { segments: [{ value: summary.employees_count, tone: "info" }], total: employees.active_total } : undefined}
        details={employeeDetails}
      />
      <SummaryCard
        title={`Dibanding ${previousMonth}`}
        icon={change != null && change > 0 ? TrendingUp : TrendingDown}
        tone={change != null && change > 0 ? "warning" : "success"}
        value={change == null ? "-" : `${change > 0 ? "+" : change < 0 ? "−" : ""}${Math.abs(Math.round(change)).toLocaleString("id-ID")}%`}
        note={
          previous.date_from && previous.date_to
            ? `biaya lembur periode ${shortDay(previous.date_from)}–${shortDay(previous.date_to)}: ${rupiahLabel(previous.total_cost)}`
            : `biaya lembur periode sebelumnya: ${rupiahLabel(previous.total_cost)}`
        }
        details={compareDetails}
      />
    </SummaryCardGrid>
  );
}

/** +1 orang, −2 kali, 0 kali */
function signed(value: number, unit: string): string {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value)} ${unit}`;
}

/** "5,9%" */
function percent(part: number, whole: number): string {
  return whole > 0 ? `${(Math.round((part / whole) * 1000) / 10).toLocaleString("id-ID")}%` : "-";
}
