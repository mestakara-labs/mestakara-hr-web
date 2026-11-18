"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { LifeBuoy, Lock, MessageSquareHeart, Search, Smile, Sun, VenetianMask } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { Input } from "@mestakara/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";
import { cn } from "cn";

import { DateField, SelectField } from "@/components/shared/FormFields";
import { NumberCard } from "@/components/shared/NumberCard";
import { PageControls } from "@/components/shared/PageControls";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { akunModule } from "@/features/akun";
import { USER_ROLE } from "@/features/auth";
import { subUnitModule } from "@/features/sub-unit";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, toDateText } from "@/lib/date";

import { moodOption, NOTE_STATUS_OPTIONS, NOTE_TAGS, noteStatusOption } from "../domain/mood-rules";
import type { WellbeingNoteQuery } from "../domain/wellbeing";
import { moodModule } from "../mood.factory";
import { MoodBadge, MoodDailyChart, WorkGroupMoodList } from "./MoodCharts";
import { NoteSheet } from "./NoteSheet";

const NOTES_PER_PAGE = 20;
const EVENT_TABS = [
  { value: "all", label: "Masuk + Pulang" },
  { value: "clock_in", label: "Masuk" },
  { value: "clock_out", label: "Pulang" },
];

/** Rentang bawaan: 7 hari terakhir. */
function defaultRange() {
  const to = new Date();
  const from = new Date(to);
  from.setDate(to.getDate() - 7);
  return { from: toDateText(from), to: toDateText(to) };
}

/**
 * Halaman MOOD & CURHAT (khusus Admin SDM; desain figcraft "Mood & Curhat – Dasbor"):
 *
 *   Dari [tgl] Sampai [tgl]  Sub unit [▾]
 *   🔒 Data sensitif ... setiap pembukaan curhat dicatat
 *   [Absen dengan Mood] [Mood Dominan] [Curhat Masuk] [Perlu Tindak Lanjut]
 *   ┌ Mood per Hari (Masuk+Pulang | Masuk | Pulang) ┐ ┌ Mood per Regu Kerja ┐
 *   Daftar Curhat: (Semua)(Baru)(Perlu Tindak Lanjut)(Selesai)(Anonim)  [cari isi]
 */
export function MoodPage() {
  const [range, setRange] = useState(defaultRange);
  const [subUnitId, setSubUnitId] = useState("");
  const [eventType, setEventType] = useState("all");
  const [notesQuery, setNotesQuery] = useState<Omit<WellbeingNoteQuery, "from" | "to" | "sub_unit_id">>({
    status: "",
    mood: "",
    tag: "",
    anonymous: "",
    search: "",
    page: 1,
    per_page: NOTES_PER_PAGE,
  });
  const [searchText, setSearchText] = useState("");
  const [openedId, setOpenedId] = useState<string | null>(null);

  const summary = useLoad(
    () => moodModule.repository.summary({ ...range, sub_unit_id: subUnitId, event_type: eventType }),
    [range.from, range.to, subUnitId, eventType],
  );
  const notes = useLoad(
    () => moodModule.repository.listNotes({ ...notesQuery, ...range, sub_unit_id: subUnitId }),
    [range.from, range.to, subUnitId, ...Object.values(notesQuery)],
  );
  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  // Penanggung jawab tindak lanjut = akun Admin SDM.
  const owners = useLoad(() => akunModule.repository.list(), []);
  const ownerOptions = (owners.data ?? [])
    .filter((account) => account.role === USER_ROLE.adminSdm && account.is_active)
    .map((account) => ({ value: account.id, label: account.name }));

  function changeNotes(patch: Partial<typeof notesQuery>) {
    setNotesQuery((previous) => ({ ...previous, ...patch, page: patch.page ?? 1 }));
  }

  function applySearch(event: FormEvent) {
    event.preventDefault();
    changeNotes({ search: searchText.trim() });
  }

  const data = summary.data;
  const dominant = data?.dominant ? moodOption(data.dominant.mood) : null;
  const moodRate = data && data.events_total > 0 ? Math.round((data.events_with_mood / data.events_total) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Mood & Curhat"
        description="Sinyal kesejahteraan karyawan dari absen masuk & pulang. Isi curhat hanya dapat dibaca Admin SDM; atasan tidak melihatnya."
      />

      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <DateField id="from" label="Dari" value={range.from} onChange={(from) => setRange({ ...range, from })} />
          <DateField id="to" label="Sampai" value={range.to} onChange={(to) => setRange({ ...range, to })} minDate={range.from} />
          <SelectField
            id="sub_unit"
            label="Sub Unit"
            value={subUnitId}
            onChange={setSubUnitId}
            options={(subUnits.data ?? []).map((subUnit) => ({ value: subUnit.id, label: subUnit.name }))}
            emptyLabel="Semua sub unit"
          />
        </CardContent>
      </Card>

      <div className="flex items-start gap-2.5 rounded-xl bg-navy-50 px-4 py-3 typo-body-s text-fg-heading">
        <Lock className="mt-0.5 size-4 shrink-0" />
        Data sensitif. Setiap pembukaan curhat dicatat di log akses. Curhat anonim disimpan tanpa tautan ke identitas karyawan dan
        waktunya ditampilkan secara kasar.
      </div>

      {summary.error && <PageError message={summary.error} />}
      {data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <NumberCard
            title="Absen dengan Mood"
            icon={Smile}
            value={`${moodRate}%`}
            note={`${data.events_with_mood.toLocaleString("id-ID")} dari ${data.events_total.toLocaleString("id-ID")} absen`}
          />
          <NumberCard
            title="Mood Dominan"
            icon={Sun}
            textValue
            value={dominant ? `${dominant.label} ${dominant.emoji}` : "-"}
            note={
              data.dominant
                ? `${Math.round(data.dominant.share)}% · ${data.dominant.change_vs_previous >= 0 ? "naik" : "turun"} ${Math.abs(
                    Math.round(data.dominant.change_vs_previous),
                  )}% dari periode sebelumnya`
                : "Belum ada data"
            }
          />
          <NumberCard
            title="Curhat Masuk"
            icon={MessageSquareHeart}
            value={data.notes.total}
            note={`${data.notes.anonymous} anonim · ${data.notes.named} bernama`}
          />
          <NumberCard
            title="Perlu Tindak Lanjut"
            icon={LifeBuoy}
            value={data.needs_follow_up.count}
            note={`${data.needs_follow_up.wants_supervisor_talk} bertag "Ingin diskusi dengan atasan"`}
          />
        </div>
      )}

      {data && (
        <div className="grid items-start gap-5 xl:grid-cols-[1fr_26rem]">
          <Card>
            <CardHeader>
              <CardTitle>Mood per Hari</CardTitle>
              <CardDescription>Proporsi mood dari absen masuk dan pulang.</CardDescription>
              <CardAction>
                <div className="flex overflow-hidden rounded-full border border-border typo-label-s" role="group" aria-label="Jenis absen">
                  {EVENT_TABS.map((tab) => (
                    <button
                      key={tab.value}
                      type="button"
                      aria-pressed={eventType === tab.value}
                      onClick={() => setEventType(tab.value)}
                      className={cn("px-3 py-1.5", eventType === tab.value ? "bg-brand text-fg-on-brand" : "text-fg-secondary hover:bg-subtle")}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </CardAction>
            </CardHeader>
            <CardContent>
              <MoodDailyChart daily={data.daily} />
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

      <Card>
        <CardHeader>
          <CardTitle>Daftar Curhat</CardTitle>
          <CardDescription>Diurutkan dari yang terbaru. Klik baris untuk membaca dan mencatat tindak lanjut.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Chip active={!notesQuery.status && !notesQuery.anonymous} onClick={() => changeNotes({ status: "", anonymous: "" })}>
              Semua
            </Chip>
            {NOTE_STATUS_OPTIONS.filter((option) => option.value !== "read").map((option) => (
              <Chip key={option.value} active={notesQuery.status === option.value} onClick={() => changeNotes({ status: notesQuery.status === option.value ? "" : option.value })}>
                {option.label}
              </Chip>
            ))}
            <Chip active={notesQuery.anonymous === "true"} onClick={() => changeNotes({ anonymous: notesQuery.anonymous === "true" ? "" : "true" })}>
              Anonim
            </Chip>
          </div>
          <div className="grid gap-4 md:grid-cols-[16rem_1fr]">
            <SelectField
              id="tag"
              label="Tag"
              value={notesQuery.tag}
              onChange={(tag) => changeNotes({ tag })}
              options={NOTE_TAGS}
              emptyLabel="Semua tag"
            />
            <form onSubmit={applySearch} className="flex items-end gap-2">
              <Input aria-label="Cari isi curhat" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Cari isi curhat..." />
              <Button type="submit" variant="outline">
                <Search />
                Cari
              </Button>
            </form>
          </div>

          {notes.loading && <PageLoading label="Memuat curhat..." />}
          {notes.error && <PageError message={notes.error} />}
          {notes.data && (
            <>
              <div className="overflow-x-auto">
                <Table className="min-w-220">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Waktu</TableHead>
                      <TableHead>Pengirim</TableHead>
                      <TableHead>Mood</TableHead>
                      <TableHead>Isi Curhat</TableHead>
                      <TableHead>Tag</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {notes.data.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="py-8 text-center text-fg-tertiary">
                          Tidak ada curhat untuk saringan ini.
                        </TableCell>
                      </TableRow>
                    ) : (
                      notes.data.items.map((note) => {
                        const status = noteStatusOption(note.status);
                        return (
                          <TableRow key={note.id} className="cursor-pointer" onClick={() => setOpenedId(note.id)}>
                            <TableCell className="whitespace-nowrap">
                              <p>{formatDate(note.received.date)}</p>
                              <p className="typo-body-s text-fg-tertiary">
                                {note.received.time ?? note.received.part_of_day} · {note.event_type === "clock_in" ? "Masuk" : "Pulang"}
                              </p>
                            </TableCell>
                            <TableCell>
                              {note.employee ? (
                                <>
                                  <p className="font-medium text-fg-heading">{note.employee.name}</p>
                                  <p className="typo-body-s text-fg-tertiary">{note.employee.work_group_name ?? "-"}</p>
                                </>
                              ) : (
                                <span className="flex items-center gap-2 text-fg-secondary">
                                  <VenetianMask className="size-4" />
                                  Anonim
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              <MoodBadge mood={note.mood} />
                            </TableCell>
                            <TableCell className="max-w-96">
                              <p className="line-clamp-2 typo-body-s text-fg-primary">{note.text || "(hanya tag)"}</p>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {note.tags.map((tag) => (
                                  <Badge key={tag} variant="neutral" dot={false}>
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={status.tone}>{status.label}</Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
              <PageControls
                page={notes.data.meta.current_page}
                lastPage={notes.data.meta.last_page}
                perPage={notes.data.meta.per_page}
                total={notes.data.meta.total}
                loading={notes.refreshing}
                onChange={(page) => changeNotes({ page })}
                unit="curhat"
              />
            </>
          )}
        </CardContent>
      </Card>

      <NoteSheet
        noteId={openedId}
        owners={ownerOptions}
        onClose={() => setOpenedId(null)}
        onSaved={() => {
          notes.reload();
          summary.reload();
        }}
      />
    </>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 typo-label-m",
        active ? "border-brand bg-brand-subtle text-fg-brand" : "border-border text-fg-secondary hover:bg-subtle",
      )}
    >
      {children}
    </button>
  );
}
