"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Briefcase, Check, MapPinOff, Pencil, Search, TriangleAlert, UserCheck, WifiOff } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { Checkbox } from "@mestakara/ui/checkbox";
import { Input } from "@mestakara/ui/input";
import { toast } from "@mestakara/ui/sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";

import { SelectField } from "@/components/shared/FormFields";
import { FilterChip } from "@/components/shared/FilterChip";
import { NumberCard } from "@/components/shared/NumberCard";
import { PageControls } from "@/components/shared/PageControls";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { PeriodFilter } from "@/features/karyawan/ui";
import { reguKerjaModule } from "@/features/regu-kerja";
import { subUnitModule } from "@/features/sub-unit";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatDateTime, formatDayName } from "@/lib/date";
import { ApiError } from "@/lib/http-client";
import { currentPeriod, toPeriodParam, type DataPeriod } from "@/lib/period-rules";

import { absenBertandaModule } from "../absen-bertanda.factory";
import type { AttendanceFlag, FlaggedAttendance, FlaggedAttendanceQuery } from "../domain/flagged-attendance";
import {
  canMarkReviewed,
  EVENT_TYPE_LABEL,
  FLAG_OPTIONS,
  FLAG_TONE,
  FLAGGED_PER_PAGE,
  flagLabel,
  formatDelay,
  locationNote,
  REVIEW_STATUS_OPTIONS,
  reviewStatusOption,
} from "../domain/flagged-attendance-rules";
import { CORRECTION_URL, FlaggedAttendanceSheet } from "./FlaggedAttendanceSheet";

/** Tahun paling awal yang bisa dipilih (aplikasi mobile mulai dipakai 2026). */
const FIRST_MOBILE_YEAR = 2026;

/**
 * Halaman ABSEN BERTANDA (desain figcraft "Absen Bertanda – Daftar"):
 *
 *   📅 Periode [▾]
 *   [Di Luar Area] [Offline] [Oleh Atasan] [Dinas Luar]
 *   (Semua) (Di luar area) (Offline) (Oleh atasan) (Dinas luar) (Ditolak periode dikunci)   Sub unit [▾] Regu [▾] Tinjauan [▾]
 *   ☐ Karyawan | Tanggal & Jenis | Waktu Kejadian / Diterima | Lokasi / Jarak | Tanda | Pencatat | Tinjauan
 *   [2 absen dipilih ........................ Tandai Sudah Ditinjau | Koreksi Manual]
 *
 * Saringan & halaman diproses SERVER. Klik baris = panel detail berpeta.
 */
export function AbsenBertandaPage() {
  const [period, setPeriod] = useState<DataPeriod>(() => currentPeriod());
  const periodParam = toPeriodParam(period);
  const [query, setQuery] = useState<Omit<FlaggedAttendanceQuery, "period">>({
    flags: [],
    review_status: "",
    sub_unit_id: "",
    work_group_id: "",
    search: "",
    page: 1,
    per_page: FLAGGED_PER_PAGE,
  });
  const [searchText, setSearchText] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [opened, setOpened] = useState<FlaggedAttendance | null>(null);
  const [savingBulk, setSavingBulk] = useState(false);

  const list = useLoad(
    () => absenBertandaModule.repository.list({ ...query, period: periodParam }),
    [periodParam, query.flags.join(","), query.review_status, query.sub_unit_id, query.work_group_id, query.search, query.page, query.per_page],
  );
  const summary = useLoad(() => absenBertandaModule.repository.summary(periodParam), [periodParam]);
  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const workGroups = useLoad(() => reguKerjaModule.repository.list(), []);

  function changeQuery(patch: Partial<typeof query>) {
    setQuery((previous) => ({ ...previous, ...patch, page: patch.page ?? 1 }));
    setSelected(new Set());
  }

  function toggleFlag(flag: AttendanceFlag) {
    const flags = query.flags.includes(flag) ? query.flags.filter((item) => item !== flag) : [...query.flags, flag];
    changeQuery({ flags });
  }

  function applySearch(event: FormEvent) {
    event.preventDefault();
    changeQuery({ search: searchText.trim() });
  }

  function reloadAll() {
    list.reload();
    summary.reload();
    setSelected(new Set());
  }

  async function decideOne(row: FlaggedAttendance, note: string, decision: "review" | "correct") {
    try {
      if (decision === "review") await absenBertandaModule.repository.review([row.id], note);
      else await absenBertandaModule.repository.directCorrection([row.id], note);
      toast.success(decision === "review" ? "Absen ditandai sudah ditinjau" : "Absen diarahkan ke koreksi manual");
      setOpened(null);
      reloadAll();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi.");
    }
  }

  async function decideSelected(decision: "review" | "correct") {
    setSavingBulk(true);
    try {
      if (decision === "review") await absenBertandaModule.repository.review([...selected], "");
      else await absenBertandaModule.repository.directCorrection([...selected], "");
      toast.success(
        decision === "review" ? `${selected.size} absen ditandai sudah ditinjau` : `${selected.size} absen diarahkan ke koreksi manual`,
      );
      reloadAll();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setSavingBulk(false);
    }
  }

  const rows = list.data?.items ?? [];
  const selectable = rows.filter(canMarkReviewed);
  const allSelected = selectable.length > 0 && selectable.every((row) => selected.has(row.id));
  const groupOptions = (workGroups.data ?? [])
    .filter((group) => !query.sub_unit_id || group.sub_unit.id === query.sub_unit_id)
    .map((group) => ({ value: group.id, label: group.name }));

  return (
    <>
      <PageHeader
        title="Rekap Daftar Hadir"
        description="Absen dari aplikasi mobile yang perlu ditinjau: di luar area, offline, oleh atasan, dan dinas luar. Koreksi jam atau kode kehadiran tetap lewat Koreksi Manual."
      />

      <PeriodFilter
        value={period}
        onChange={(next) => {
          setPeriod(next);
          changeQuery({});
        }}
        firstYear={FIRST_MOBILE_YEAR}
        loading={list.refreshing}
      />

      {summary.data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <NumberCard
            title="Di Luar Area"
            icon={MapPinOff}
            value={summary.data.by_flag.outside_area ?? 0}
            note={`${summary.data.unreviewed} absen bertanda belum ditinjau`}
          />
          <NumberCard
            title="Offline"
            icon={WifiOff}
            value={summary.data.by_flag.offline ?? 0}
            note={
              summary.data.average_offline_sync_delay_minutes === null
                ? "tidak ada absen offline"
                : `jeda sinkron rata-rata ${formatDelay(summary.data.average_offline_sync_delay_minutes)}`
            }
          />
          <NumberCard
            title="Oleh Atasan"
            icon={UserCheck}
            value={summary.data.by_flag.by_supervisor ?? 0}
            note={`oleh ${summary.data.supervisor_recorders} atasan`}
          />
          <NumberCard
            title="Dinas Luar"
            icon={Briefcase}
            value={summary.data.by_flag.field_duty ?? 0}
            note={`${summary.data.by_status.awaiting_supervisor ?? 0} menunggu atasan`}
          />
        </div>
      )}

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Saring tanda">
            <FilterChip active={query.flags.length === 0} onClick={() => changeQuery({ flags: [] })}>
              Semua
            </FilterChip>
            {FLAG_OPTIONS.map((option) => (
              <FilterChip key={option.value} active={query.flags.includes(option.value)} onClick={() => toggleFlag(option.value)}>
                {option.label}
              </FilterChip>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SelectField
              id="sub_unit_id"
              label="Sub Unit"
              value={query.sub_unit_id}
              onChange={(value) => changeQuery({ sub_unit_id: value, work_group_id: "" })}
              options={(subUnits.data ?? []).map((subUnit) => ({ value: subUnit.id, label: subUnit.name }))}
              emptyLabel="Semua sub unit"
            />
            <SelectField
              id="work_group_id"
              label="Regu"
              value={query.work_group_id}
              onChange={(value) => changeQuery({ work_group_id: value })}
              options={groupOptions}
              emptyLabel="Semua regu"
            />
            <SelectField
              id="review_status"
              label="Tinjauan"
              value={query.review_status}
              onChange={(value) => changeQuery({ review_status: value })}
              options={REVIEW_STATUS_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
              emptyLabel="Semua status"
            />
            <form onSubmit={applySearch} className="flex items-end gap-2">
              <Input
                aria-label="Cari nama karyawan"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Cari nama karyawan..."
              />
              <Button type="submit" variant="outline">
                <Search />
                Cari
              </Button>
            </form>
          </div>

          {selected.size > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-brand px-4 py-3 text-fg-on-brand">
              <span className="typo-label-m">{selected.size} absen dipilih</span>
              <span className="flex-1" />
              <Button size="sm" variant="tonal" onClick={() => decideSelected("review")} disabled={savingBulk}>
                <Check />
                {savingBulk ? "Menyimpan..." : "Tandai Sudah Ditinjau"}
              </Button>
              <Button size="sm" variant="tonal" onClick={() => decideSelected("correct")} disabled={savingBulk}>
                <TriangleAlert />
                Arahkan Koreksi
              </Button>
              <Button size="sm" variant="accent" asChild>
                <Link href={CORRECTION_URL}>
                  <Pencil />
                  Koreksi Manual
                </Link>
              </Button>
            </div>
          )}

          {list.loading && <PageLoading label="Memuat absen bertanda..." />}
          {list.error && <PageError message={list.error} />}

          {list.data && (
            <>
              <div className="overflow-x-auto">
                <Table className="min-w-260">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox
                          aria-label="Pilih semua yang perlu ditinjau"
                          checked={allSelected}
                          disabled={selectable.length === 0}
                          onCheckedChange={(checked) =>
                            setSelected(checked === true ? new Set(selectable.map((row) => row.id)) : new Set())
                          }
                        />
                      </TableHead>
                      <TableHead>Karyawan</TableHead>
                      <TableHead>Tanggal & Jenis</TableHead>
                      <TableHead>Waktu Kejadian / Diterima</TableHead>
                      <TableHead>Lokasi / Jarak</TableHead>
                      <TableHead>Tanda</TableHead>
                      <TableHead>Pencatat</TableHead>
                      <TableHead>Tinjauan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="py-8 text-center text-fg-tertiary">
                          Tidak ada absen bertanda untuk saringan ini.
                        </TableCell>
                      </TableRow>
                    ) : (
                      rows.map((row) => {
                        const status = reviewStatusOption(row.review.status);
                        return (
                          <TableRow key={row.id} className="cursor-pointer" onClick={() => setOpened(row)}>
                            <TableCell onClick={(event) => event.stopPropagation()}>
                              <Checkbox
                                aria-label={`Pilih absen ${row.employee.name}`}
                                disabled={!canMarkReviewed(row)}
                                checked={selected.has(row.id)}
                                onCheckedChange={(checked) =>
                                  setSelected((previous) => {
                                    const next = new Set(previous);
                                    if (checked === true) next.add(row.id);
                                    else next.delete(row.id);
                                    return next;
                                  })
                                }
                              />
                            </TableCell>
                            <TableCell>
                              <p className="font-medium text-fg-heading">{row.employee.name}</p>
                              <p className="typo-body-s text-fg-tertiary">{row.work_group?.name ?? "-"}</p>
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              <p>
                                {formatDayName(row.date).slice(0, 3)}, {formatDate(row.date)}
                              </p>
                              <p className="typo-body-s text-fg-tertiary">{EVENT_TYPE_LABEL[row.event_type]}</p>
                            </TableCell>
                            <TableCell className="whitespace-nowrap">
                              <p>
                                {timeOf(row.occurred_at)} ·{" "}
                                {row.time_source === "device" ? "jam HP" : "waktu server"}
                              </p>
                              <p className="typo-body-s text-fg-tertiary">
                                diterima {formatDateTime(row.received_at)} · jeda {formatDelay(row.sync_delay_minutes)}
                              </p>
                            </TableCell>
                            <TableCell>
                              <p>{row.location.name ?? (row.flags.includes("by_supervisor") ? "GPS atasan" : "-")}</p>
                              <p className="typo-body-s text-fg-tertiary">{locationNote(row)}</p>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {row.flags.map((flag) => (
                                  <Badge key={flag} variant={FLAG_TONE[flag]} dot={false}>
                                    {flagLabel(flag)}
                                  </Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell>{row.recorded_by?.name ?? "Mandiri"}</TableCell>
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
                page={list.data.meta.current_page}
                lastPage={list.data.meta.last_page}
                perPage={list.data.meta.per_page}
                total={list.data.meta.total}
                loading={list.refreshing}
                onChange={(page) => changeQuery({ page })}
                unit="absen"
              />
              <p className="typo-body-s text-fg-tertiary">
                Jam kejadian online = waktu server; offline = jam HP (selalu ditandai Offline). Kolom Diterima menunjukkan jeda sinkron.
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <FlaggedAttendanceSheet row={opened} onClose={() => setOpened(null)} onDecide={decideOne} />
    </>
  );
}

/** "2026-11-03T06:52:00+07:00" -> "06.52" */
function timeOf(isoText: string): string {
  return new Date(isoText).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}
