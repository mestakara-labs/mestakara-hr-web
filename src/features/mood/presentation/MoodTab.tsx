"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";
import { cn } from "cn";

import { DateRangeFilter } from "@/components/shared/DateRangeFilter";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { akunModule } from "@/features/akun";
import { isSuperadminRole } from "@/features/auth";
import { reguKerjaModule } from "@/features/regu-kerja";
import { subUnitModule } from "@/features/sub-unit";
import { useLoad } from "@/hooks/useLoad";
import { formatDateTime } from "@/lib/date";
import { currentWeekRange, type DateRange } from "@/lib/date-range-rules";

import { MOODS } from "../domain/mood-rules";
import type { MoodCounts, WellbeingSummary } from "../domain/wellbeing";
import { moodModule } from "../mood.factory";
import { MoodDailyChart, WorkGroupMoodList } from "./MoodCharts";
import { MoodSummaryCards } from "./MoodSummaryCards";
import { NotesTableSection } from "./NotesTableSection";
import { NoteSheet } from "./NoteSheet";

type EventView = "all" | "clock_in" | "clock_out";

const EVENT_TABS: { value: EventView; label: string }[] = [
  { value: "all", label: "Masuk + Pulang" },
  { value: "clock_in", label: "Masuk" },
  { value: "clock_out", label: "Pulang" },
];

/**
 * Mood per hari untuk grafik. Backend baru mengirim `by_day` (masuk & pulang terpisah), jadi pilihan Masuk / Pulang
 * dihitung di browser; backend lama hanya `daily` (sudah sesuai `event_type` yang dikirim).
 */
function dailyOf(summary: WellbeingSummary, view: EventView): WellbeingSummary["daily"] {
  if (!summary.by_day) return summary.daily;
  return summary.by_day.map((day) => {
    const counts = Object.fromEntries(
      MOODS.map((mood) => [
        mood.value,
        (view !== "clock_out" ? day.clock_in[mood.value] : 0) + (view !== "clock_in" ? day.clock_out[mood.value] : 0),
      ]),
    ) as MoodCounts;
    return { date: day.date, counts };
  });
}

/**
 * TAB "MOOD & CURHAT" di Rekap Daftar Hadir (desain v2, khusus Superadmin):
 *
 *   🔒 Data sensitif. Setiap pembukaan curhat dicatat di log akses ...
 *   [📅 Periode 17 – 23 Nov] [Semua subunit ▾] [Semua regu ▾]                       ↺ Minggu Ini
 *   [Absen dengan Mood] [Sebaran Mood] [Curhat Masuk] [Perlu Tindak Lanjut]
 *   ┌ Mood per Hari (Masuk + Pulang | Masuk | Pulang) ┐ ┌ Mood per Regu Kerja ┐
 *   Daftar Curhat (ServerDataTable 15 kolom; klik Buka -> sheet curhat)
 *
 * Periode, subunit, dan regu berlaku untuk ringkasan, grafik, dan daftar curhat. Curhat anonim tidak ikut saat
 * menyaring per regu (identitasnya tidak disimpan).
 */
export function MoodTab() {
  const [range, setRange] = useState<DateRange>(() => currentWeekRange());
  const [subUnitId, setSubUnitId] = useState("");
  const [workGroupId, setWorkGroupId] = useState("");
  const [view, setView] = useState<EventView>("all");
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [notesVersion, setNotesVersion] = useState(0);

  const summary = useLoad(
    () =>
      moodModule.repository.summary({ from: range.from, to: range.to, sub_unit_id: subUnitId, work_group_id: workGroupId, event_type: view }),
    // Backend baru: by_day berisi masuk & pulang, jadi pilihan tampilan tidak perlu memuat ulang ringkasan.
    [range.from, range.to, subUnitId, workGroupId, view],
  );
  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const workGroups = useLoad(() => reguKerjaModule.repository.list(), []);
  // Penanggung jawab tindak lanjut = akun Superadmin aktif.
  const owners = useLoad(() => akunModule.repository.list(), []);
  const ownerOptions = (owners.data ?? [])
    .filter((account) => isSuperadminRole(account.role) && account.is_active)
    .map((account) => ({ value: account.id, label: account.name }));

  const groupsInSubUnit = (workGroups.data ?? []).filter((group) => !subUnitId || group.sub_unit.id === subUnitId);
  const data = summary.data;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-2.5 rounded-xl bg-info-subtle px-4 py-3 typo-body-s text-fg-heading">
        <Lock className="mt-0.5 size-4 shrink-0" />
        Data sensitif. Setiap pembukaan curhat dicatat di log akses. Curhat anonim disimpan tanpa tautan ke identitas karyawan dan
        waktunya ditampilkan secara kasar.
      </div>

      <DateRangeFilter
        value={range}
        onChange={setRange}
        loading={summary.refreshing}
        reset={{ label: "Minggu Ini", range: currentWeekRange }}
        note={`Periode, subunit, dan regu berlaku untuk ringkasan, grafik mood, dan daftar curhat di bawah. Data per ${formatDateTime(new Date().toISOString())}.`}
      >
        <NativeSelect
          aria-label="Subunit"
          value={subUnitId}
          onChange={(event) => {
            setSubUnitId(event.target.value);
            setWorkGroupId("");
          }}
          className="w-52"
        >
          <NativeSelectOption value="">Semua subunit</NativeSelectOption>
          {(subUnits.data ?? []).map((item) => (
            <NativeSelectOption key={item.id} value={item.id}>
              {item.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Regu" value={workGroupId} onChange={(event) => setWorkGroupId(event.target.value)} className="w-48">
          <NativeSelectOption value="">Semua regu</NativeSelectOption>
          {groupsInSubUnit.map((group) => (
            <NativeSelectOption key={group.id} value={group.id}>
              {group.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </DateRangeFilter>

      {summary.loading && <PageLoading label="Memuat ringkasan mood..." />}
      {summary.error && <PageError message={summary.error} />}
      {data && <MoodSummaryCards summary={data} />}

      {data && (
        <div className="grid items-start gap-5 xl:grid-cols-[1fr_28rem]">
          <Card>
            <CardHeader>
              <CardTitle>Mood per Hari</CardTitle>
              <CardDescription>Proporsi mood dari absen masuk dan pulang.</CardDescription>
              <CardAction>
                <div className="flex overflow-hidden rounded-lg bg-subtle p-0.5 typo-label-s" role="group" aria-label="Jenis absen">
                  {EVENT_TABS.map((tab) => (
                    <button
                      key={tab.value}
                      type="button"
                      aria-pressed={view === tab.value}
                      onClick={() => setView(tab.value)}
                      className={cn(
                        "rounded-md px-3 py-1.5",
                        view === tab.value ? "bg-surface text-fg-heading shadow-sm" : "text-fg-secondary hover:text-fg-heading",
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </CardAction>
            </CardHeader>
            <CardContent>
              <MoodDailyChart daily={dailyOf(data, view)} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Mood per Regu Kerja</CardTitle>
              <CardDescription>Persentase Lelah + Stres; makin pekat makin perlu perhatian.</CardDescription>
            </CardHeader>
            <CardContent>
              <WorkGroupMoodList groups={data.by_work_group} />
            </CardContent>
          </Card>
        </div>
      )}

      <NotesTableSection
        filter={{ from: range.from, to: range.to, sub_unit_id: subUnitId, work_group_id: workGroupId }}
        onOpen={setOpenedId}
        refreshKey={notesVersion}
      />

      <NoteSheet
        noteId={openedId}
        owners={ownerOptions}
        onClose={() => setOpenedId(null)}
        onSaved={() => {
          setNotesVersion((version) => version + 1);
          summary.reload();
        }}
      />
    </div>
  );
}
