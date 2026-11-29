import { LifeBuoy, MessageSquareText, Smile, Sun } from "lucide-react";

import type { StatTone } from "@/components/shared/ProportionBar";
import { SummaryCard, SummaryCardGrid } from "@/components/shared/SummaryCard";

import { MOODS, moodOption } from "../domain/mood-rules";
import type { MoodCounts, WellbeingSummary } from "../domain/wellbeing";

const count = (value: number | null | undefined) => (value == null ? "-" : value.toLocaleString("id-ID"));
const percent = (value: number | null | undefined) => (value == null ? "-" : `${value.toLocaleString("id-ID", { maximumFractionDigits: 0 })}%`);

/** Warna bilah per mood (sama dengan urutan MOODS: senang, semangat, biasa, lelah, stres). */
const MOOD_TONE: Record<string, StatTone> = { senang: "success", semangat: "info", biasa: "neutral", lelah: "warning", stres: "danger" };

/** Jumlahkan mood semua hari (cadangan bila backend belum mengirim `mood_distribution`). */
function sumDaily(summary: WellbeingSummary): MoodCounts {
  const total = Object.fromEntries(MOODS.map((mood) => [mood.value, 0])) as MoodCounts;
  summary.daily.forEach((day) => MOODS.forEach((mood) => (total[mood.value] += day.counts[mood.value] ?? 0)));
  return total;
}

/**
 * EMPAT KARTU RINGKASAN tab Mood & Curhat (desain v2):
 *
 *   [Absen dengan Mood 71%] [Sebaran Mood: Senang 36%] [Curhat Masuk 86 curhat] [Perlu Tindak Lanjut 5 curhat]
 *
 * Angka desain v2 diambil dari blok baru ringkasan (`mood_coverage`, `mood_distribution`, `notes.*`, `follow_up`);
 * bila belum ada (backend / mock lama), dihitung dari isian lama sebisanya.
 */
export function MoodSummaryCards({ summary }: { summary: WellbeingSummary }) {
  const coverage = summary.mood_coverage;
  const coverageRate = coverage?.rate ?? (summary.events_total ? (summary.events_with_mood / summary.events_total) * 100 : 0);
  const withMood = coverage?.with_mood ?? summary.events_with_mood;
  const events = coverage?.events ?? summary.events_total;

  const counts = summary.mood_distribution?.counts ?? sumDaily(summary);
  const moodTotal = MOODS.reduce((sum, mood) => sum + counts[mood.value], 0);
  const topValue = summary.mood_distribution?.top ?? summary.dominant?.mood ?? null;
  const top = moodOption(topValue);
  const topRate = summary.mood_distribution?.top_rate ?? summary.dominant?.share ?? 0;
  const topChange = summary.mood_distribution?.top_change_rate ?? summary.dominant?.change_vs_previous ?? null;

  const notes = summary.notes;
  const followUp = summary.follow_up ?? {
    open: summary.needs_follow_up.count,
    by_topic: [{ label: "Ingin Diskusi dengan Atasan", count: summary.needs_follow_up.wants_supervisor_talk }],
    avg_response_days: null,
  };

  return (
    <SummaryCardGrid>
      <SummaryCard
        title="Absen dengan Mood"
        icon={Smile}
        value={events ? percent(coverageRate) : "-"}
        note={`${count(withMood)} dari ${count(events)} absen mengisi mood`}
        bar={{ segments: [{ value: withMood, tone: "success" }], total: events }}
        details={
          coverage
            ? [
                { label: "Saat Absen Masuk", value: count(coverage.clock_in) },
                { label: "Saat Absen Pulang", value: count(coverage.clock_out) },
                { label: "Tanpa Mood", value: count(coverage.without_mood) },
                { label: "Karyawan Mengisi", value: `${count(coverage.employees)} orang` },
              ]
            : undefined
        }
      />
      <SummaryCard
        title="Sebaran Mood"
        icon={Sun}
        tone="info"
        value={top ? top.label : "-"}
        unit={top ? percent(topRate) : undefined}
        note={
          top
            ? `terbanyak${topChange !== null ? ` · ${topChange >= 0 ? "naik" : "turun"} ${Math.abs(Math.round(topChange))}% dari rentang sebelumnya` : ""}`
            : "belum ada mood di periode ini"
        }
        bar={moodTotal ? { segments: MOODS.map((mood) => ({ value: counts[mood.value], tone: MOOD_TONE[mood.value], label: mood.label })) } : undefined}
        details={[
          { label: "Senang", value: count(counts.senang), dot: "success" },
          { label: "Semangat", value: count(counts.semangat), dot: "info" },
          { label: "Biasa", value: count(counts.biasa), dot: "neutral" },
          { label: "Lelah dan Stres", value: count(counts.lelah + counts.stres), dot: "danger" },
        ]}
      />
      <SummaryCard
        title="Curhat Masuk"
        icon={MessageSquareText}
        tone="info"
        value={count(notes.total)}
        unit="curhat"
        note={`${count(notes.anonymous)} anonim · ${count(notes.named)} bernama`}
        bar={
          notes.new !== undefined
            ? {
                segments: [
                  { value: notes.new ?? 0, tone: "info", label: "Baru" },
                  { value: notes.read ?? 0, tone: "neutral", label: "Dibaca" },
                  { value: notes.follow_up ?? 0, tone: "warning", label: "Perlu Tindak Lanjut" },
                  { value: notes.done ?? 0, tone: "success", label: "Selesai" },
                ],
              }
            : undefined
        }
        details={
          notes.new !== undefined
            ? [
                { label: "Baru", value: count(notes.new ?? 0), dot: "info" },
                { label: "Dibaca", value: count(notes.read ?? 0), dot: "neutral" },
                { label: "Perlu Tindak Lanjut", value: count(notes.follow_up ?? 0), dot: "warning" },
                { label: "Selesai", value: count(notes.done ?? 0), dot: "success" },
              ]
            : undefined
        }
      />
      <SummaryCard
        title="Perlu Tindak Lanjut"
        icon={LifeBuoy}
        tone="danger"
        value={count(followUp.open)}
        unit="curhat"
        note={`belum ditangani dari ${count(notes.total)} curhat`}
        bar={{ segments: [{ value: followUp.open, tone: "warning" }], total: Math.max(notes.total, followUp.open) }}
        details={[
          ...followUp.by_topic.slice(0, 3).map((topic) => ({ label: topic.label, value: count(topic.count) })),
          {
            label: "Rata-rata Waktu Tanggap",
            value: followUp.avg_response_days === null ? "-" : `${followUp.avg_response_days.toLocaleString("id-ID", { maximumFractionDigits: 1 })} hari`,
          },
        ]}
      />
    </SummaryCardGrid>
  );
}
