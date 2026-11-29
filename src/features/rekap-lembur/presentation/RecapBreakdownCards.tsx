import { Building2, CalendarDays } from "lucide-react";

import { percentLabel, RankingBarCard, type RankingBarRow } from "@/components/shared/RankingBarCard";
import { hoursLabel, rupiahLabel } from "@/features/approval-lembur";
import { toDateText } from "@/lib/date";

import type { OvertimeRecapSummary } from "../domain/overtime-recap";
import { isRunningWeek } from "../domain/overtime-recap-rules";

/** "2026-11-01" .. "2026-11-07" -> "1–7 Nov"; satu hari -> "22 Nov". */
function weekRange(start: string, end: string): string {
  const month = new Date(`${end}T00:00:00`).toLocaleDateString("id-ID", { month: "short" });
  const startDay = Number(start.slice(8, 10));
  const endDay = Number(end.slice(8, 10));
  if (start === end) return `${endDay} ${month}`;
  return start.slice(0, 7) === end.slice(0, 7)
    ? `${startDay}–${endDay} ${month}`
    : `${startDay} ${new Date(`${start}T00:00:00`).toLocaleDateString("id-ID", { month: "short" })}–${endDay} ${month}`;
}

/**
 * KARTU BIAYA PER SUBUNIT & BIAYA PER MINGGU (desain v2 Rekap Lembur). Bilah = bagian dari total biaya
 * (atau jam, bila biaya tidak boleh dilihat). Minggu = Senin–Minggu, dipotong ke rentang periode.
 */
export function RecapBreakdownCards({ summary }: { summary: OvertimeRecapSummary }) {
  const byCost = summary.total_cost != null && summary.total_cost > 0;
  const whole = byCost ? summary.total_cost! : summary.total_minutes;
  const share = (cost: number | null, minutes: number) => (whole > 0 ? ((byCost ? (cost ?? 0) : minutes) / whole) * 100 : 0);
  const today = toDateText(new Date());

  const subUnitRows: RankingBarRow[] = summary.cost_by_sub_unit.map((group, index) => {
    const percent = share(group.cost, group.minutes);
    return {
      key: group.id ?? `${group.name}-${index}`,
      name: group.name ?? "Tanpa subunit",
      value: byCost ? rupiahLabel(group.cost) : hoursLabel(group.minutes),
      note: `${byCost ? `${hoursLabel(group.minutes)} · ` : ""}${percentLabel(percent)}`,
      percent,
    };
  });

  const weekRows: RankingBarRow[] = summary.cost_by_week.map((week, index) => {
    const percent = share(week.cost, week.minutes);
    return {
      key: week.week_start,
      name: `Minggu ${index + 1} · ${weekRange(week.week_start, week.week_end)}${isRunningWeek(week.week_end, today) ? " (berjalan)" : ""}`,
      value: byCost ? rupiahLabel(week.cost) : hoursLabel(week.minutes),
      note: `${byCost ? `${hoursLabel(week.minutes)} · ` : ""}${percentLabel(percent)}`,
      percent,
    };
  });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <RankingBarCard
        title="Biaya per Subunit"
        icon={Building2}
        subtitle="Diurutkan dari biaya tertinggi"
        rows={subUnitRows}
        barClass="bg-success"
        emptyMessage="Belum ada lembur disetujui pada periode ini."
      />
      <RankingBarCard
        title="Biaya per Minggu"
        icon={CalendarDays}
        subtitle="Berdasarkan tanggal lembur"
        rows={weekRows}
        barClass="bg-info"
        numbered={false}
        emptyMessage="Belum ada lembur disetujui pada periode ini."
      />
    </div>
  );
}
