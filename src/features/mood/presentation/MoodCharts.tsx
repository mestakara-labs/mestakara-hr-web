"use client";

import { cn } from "cn";

import { formatDate } from "@/lib/date";

import { MOODS, moodOption } from "../domain/mood-rules";
import type { MoodCounts, WellbeingSummary } from "../domain/wellbeing";

/** Titik warna + nama mood, mis. "● Lelah". */
export function MoodBadge({ mood }: { mood: string | null }) {
  const option = moodOption(mood);
  if (!option) return <span className="typo-body-s text-fg-tertiary">-</span>;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 typo-label-s text-fg-primary"
      style={{ backgroundColor: `${option.color}22` }}
    >
      <span className="size-2 rounded-full" style={{ backgroundColor: option.color }} aria-hidden />
      {option.label}
    </span>
  );
}

/** Keterangan warna mood di bawah grafik. */
export function MoodLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 typo-body-s text-fg-secondary">
      {MOODS.map((mood) => (
        <li key={mood.value} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ backgroundColor: mood.color }} aria-hidden />
          {mood.label}
        </li>
      ))}
    </ul>
  );
}

function total(counts: MoodCounts): number {
  return MOODS.reduce((sum, mood) => sum + (counts[mood.value] ?? 0), 0);
}

/**
 * GRAFIK MOOD PER HARI: satu batang bertumpuk per tanggal (proporsi tiap mood, tinggi sama).
 * Arahkan kursor ke batang untuk melihat angkanya.
 */
export function MoodDailyChart({ daily }: { daily: WellbeingSummary["daily"] }) {
  if (daily.length === 0) {
    return <p className="py-10 text-center typo-body-s text-fg-tertiary">Belum ada absen dengan mood pada rentang ini.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-48 items-end gap-2 overflow-x-auto pb-1" role="list" aria-label="Proporsi mood per hari">
        {daily.map((day) => {
          const sum = total(day.counts);
          const title = `${formatDate(day.date)}: ${MOODS.map((mood) => `${mood.label} ${day.counts[mood.value] ?? 0}`).join(", ")}`;
          return (
            <div key={day.date} role="listitem" className="flex min-w-9 flex-1 flex-col items-center gap-1.5" title={title}>
              <div className="flex h-40 w-full max-w-10 flex-col-reverse overflow-hidden rounded-md bg-muted">
                {sum > 0 &&
                  MOODS.map((mood) => {
                    const value = day.counts[mood.value] ?? 0;
                    return value > 0 ? (
                      <div key={mood.value} style={{ height: `${(value / sum) * 100}%`, backgroundColor: mood.color }} />
                    ) : null;
                  })}
              </div>
              <span className="whitespace-nowrap typo-label-s text-fg-tertiary">{formatDate(day.date).split(" ").slice(0, 2).join(" ")}</span>
            </div>
          );
        })}
      </div>
      <span className="sr-only">
        {daily.map((day) => `${formatDate(day.date)}: ${MOODS.map((mood) => `${mood.label} ${day.counts[mood.value] ?? 0}`).join(", ")}`).join(". ")}
      </span>
      <MoodLegend />
    </div>
  );
}

/** Daftar regu dengan persentase Lelah + Stres; makin pekat makin perlu perhatian. */
export function WorkGroupMoodList({ groups }: { groups: WellbeingSummary["by_work_group"] }) {
  if (groups.length === 0) {
    return <p className="py-6 text-center typo-body-s text-fg-tertiary">Belum ada data regu.</p>;
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
      {groups.map((group) => {
        const rate = group.tired_stress_rate;
        return (
          <li key={group.work_group.id} className="flex items-center gap-3 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate typo-label-m text-fg-heading">{group.work_group.name}</p>
              <p className="typo-body-s text-fg-tertiary">
                {group.sub_unit_name} · {group.total} absen
              </p>
            </div>
            <span
              className={cn(
                "w-16 rounded-md py-1 text-center typo-label-m tabular-nums",
                rate > 30 ? "bg-danger-subtle text-fg-danger" : rate > 15 ? "bg-orange-50 text-orange-700" : "bg-success-subtle text-fg-success",
              )}
            >
              {rate.toLocaleString("id-ID", { maximumFractionDigits: 0 })}%
            </span>
          </li>
        );
      })}
    </ul>
  );
}
