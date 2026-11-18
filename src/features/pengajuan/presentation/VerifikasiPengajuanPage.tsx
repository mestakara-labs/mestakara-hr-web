"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { CheckCheck, CircleCheck, CircleX, ClipboardCheck, Hourglass, Paperclip, Search } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { Checkbox } from "@mestakara/ui/checkbox";
import { Input } from "@mestakara/ui/input";
import { toast } from "@mestakara/ui/sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";
import { cn } from "cn";

import { SelectField } from "@/components/shared/FormFields";
import { NumberCard } from "@/components/shared/NumberCard";
import { PageControls } from "@/components/shared/PageControls";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { PeriodFilter } from "@/features/karyawan/ui";
import { subUnitModule } from "@/features/sub-unit";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatDateTime } from "@/lib/date";
import { ApiError } from "@/lib/http-client";
import { currentPeriod, toPeriodParam, type DataPeriod } from "@/lib/period-rules";

import type { SelfServiceRequest, SelfServiceRequestQuery } from "../domain/self-service-request";
import {
  canVerify,
  REQUEST_STATUS_OPTIONS,
  REQUEST_TYPE_OPTIONS,
  REQUESTS_PER_PAGE,
  requestStatusOption,
  requestTypeOption,
  supervisorDecisionText,
} from "../domain/self-service-request-rules";
import { pengajuanModule } from "../pengajuan.factory";

export const PENGAJUAN_URL = "/dashboard/absensi-mobile/pengajuan";
const FIRST_MOBILE_YEAR = 2026;

/**
 * Halaman VERIFIKASI PENGAJUAN (desain figcraft "Verifikasi Pengajuan – Daftar"):
 *
 *   📅 Periode
 *   [Menunggu Verifikasi SDM] [Menunggu Atasan] [Disetujui Bulan Ini] [Ditolak Bulan Ini]
 *   Semua 48 | Izin 14 | Cuti 9 | Lembur 19 | Dinas Luar 6
 *   (Menunggu Verifikasi SDM)(Menunggu Atasan)(Disetujui)(Ditolak)(Dibatalkan)  Sub unit [▾]  [cari]
 *   ☐ Pengaju | Jenis | Rincian | Atasan | Lampiran | Status | [Tinjau / Lihat]
 *                                                            [Verifikasi N Terpilih]
 */
export function VerifikasiPengajuanPage() {
  const [period, setPeriod] = useState<DataPeriod>(() => currentPeriod());
  const periodParam = toPeriodParam(period);
  const [query, setQuery] = useState<Omit<SelfServiceRequestQuery, "period">>({
    type: "",
    status: "pending_hr",
    sub_unit_id: "",
    search: "",
    page: 1,
    per_page: REQUESTS_PER_PAGE,
  });
  const [searchText, setSearchText] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [verifying, setVerifying] = useState(false);

  const list = useLoad(
    () => pengajuanModule.repository.list({ ...query, period: periodParam }),
    [periodParam, query.type, query.status, query.sub_unit_id, query.search, query.page, query.per_page],
  );
  const summary = useLoad(() => pengajuanModule.repository.summary(periodParam), [periodParam]);
  const subUnits = useLoad(() => subUnitModule.repository.list(), []);

  function changeQuery(patch: Partial<typeof query>) {
    setQuery((previous) => ({ ...previous, ...patch, page: patch.page ?? 1 }));
    setSelected(new Set());
  }

  function applySearch(event: FormEvent) {
    event.preventDefault();
    changeQuery({ search: searchText.trim() });
  }

  async function verifySelected() {
    setVerifying(true);
    try {
      const response = await pengajuanModule.repository.verifyBulk([...selected]);
      const { verified, failed } = response.data;
      if (verified.length > 0) toast.success(`${verified.length} pengajuan diverifikasi`);
      if (failed.length > 0) toast.error(`${failed.length} gagal: ${failed.map((item) => item.message).join("; ")}`);
      setSelected(new Set());
      list.reload();
      summary.reload();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setVerifying(false);
    }
  }

  const rows = list.data?.items ?? [];
  const selectable = rows.filter((row) => canVerify(row.status));
  const allSelected = selectable.length > 0 && selectable.every((row) => selected.has(row.id));
  const counts = list.data?.meta.counts.by_type;

  return (
    <>
      <PageHeader
        title="Verifikasi Pengajuan"
        description="Pengajuan izin, cuti, lembur, dan dinas luar dari aplikasi mobile. Urutan: disetujui atasan → diverifikasi Admin SDM → mengisi kehadiran / lembur."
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
          <NumberCard title="Menunggu Verifikasi SDM" icon={ClipboardCheck} value={summary.data.pending_hr} note="sudah disetujui atasan" />
          <NumberCard
            title="Menunggu Atasan"
            icon={Hourglass}
            value={summary.data.pending_supervisor}
            note={`${summary.data.pending_supervisor_overdue} lewat batas pengingat`}
          />
          <NumberCard title="Disetujui Bulan Ini" icon={CircleCheck} value={summary.data.approved_this_month} note="mengisi kode I, S, C & lembur" />
          <NumberCard
            title="Ditolak Bulan Ini"
            icon={CircleX}
            value={summary.data.rejected_this_month.total}
            note={`oleh atasan ${summary.data.rejected_this_month.by_supervisor} · oleh SDM ${summary.data.rejected_this_month.by_hr}`}
          />
        </div>
      )}

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap border-b border-border" role="tablist" aria-label="Jenis pengajuan">
            {[{ value: "", label: "Semua", key: "all" as const }, ...REQUEST_TYPE_OPTIONS.map((option) => ({ ...option, key: option.value }))].map(
              (tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={query.type === tab.value}
                  onClick={() => changeQuery({ type: tab.value })}
                  className={cn(
                    "-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 typo-label-l",
                    query.type === tab.value ? "border-brand text-fg-brand" : "border-transparent text-fg-secondary hover:text-fg-primary",
                  )}
                >
                  {tab.label}
                  {counts && (
                    <span className="rounded-full bg-muted px-2 py-0.5 typo-label-s text-fg-secondary">{counts[tab.key] ?? 0}</span>
                  )}
                </button>
              ),
            )}
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Saring status">
            {REQUEST_STATUS_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                active={query.status === option.value}
                onClick={() => changeQuery({ status: query.status === option.value ? "" : option.value })}
              >
                {option.label}
              </Chip>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-[16rem_1fr]">
            <SelectField
              id="sub_unit_id"
              label="Sub Unit"
              value={query.sub_unit_id}
              onChange={(value) => changeQuery({ sub_unit_id: value })}
              options={(subUnits.data ?? []).map((subUnit) => ({ value: subUnit.id, label: subUnit.name }))}
              emptyLabel="Semua sub unit"
            />
            <form onSubmit={applySearch} className="flex items-end gap-2">
              <Input aria-label="Cari nama karyawan" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Cari nama karyawan..." />
              <Button type="submit" variant="outline">
                <Search />
                Cari
              </Button>
            </form>
          </div>

          {list.loading && <PageLoading label="Memuat pengajuan..." />}
          {list.error && <PageError message={list.error} />}
          {list.data && (
            <>
              <div className="overflow-x-auto">
                <Table className="min-w-240">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox
                          aria-label="Pilih semua yang bisa diverifikasi"
                          checked={allSelected}
                          disabled={selectable.length === 0}
                          onCheckedChange={(checked) => setSelected(checked === true ? new Set(selectable.map((row) => row.id)) : new Set())}
                        />
                      </TableHead>
                      <TableHead>Pengaju</TableHead>
                      <TableHead>Jenis</TableHead>
                      <TableHead>Rincian</TableHead>
                      <TableHead>Atasan</TableHead>
                      <TableHead>Lampiran</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-24" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="py-8 text-center text-fg-tertiary">
                          Tidak ada pengajuan untuk saringan ini.
                        </TableCell>
                      </TableRow>
                    ) : (
                      rows.map((row) => (
                        <RequestRow
                          key={row.id}
                          row={row}
                          checked={selected.has(row.id)}
                          onCheck={(checked) =>
                            setSelected((previous) => {
                              const next = new Set(previous);
                              if (checked) next.add(row.id);
                              else next.delete(row.id);
                              return next;
                            })
                          }
                        />
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <div className="flex-1">
                  <PageControls
                    page={list.data.meta.current_page}
                    lastPage={list.data.meta.last_page}
                    perPage={list.data.meta.per_page}
                    total={list.data.meta.total}
                    loading={list.refreshing}
                    onChange={(page) => changeQuery({ page })}
                    unit="pengajuan"
                  />
                </div>
                <Button size="sm" onClick={verifySelected} disabled={selected.size === 0 || verifying}>
                  <CheckCheck />
                  {verifying ? "Memverifikasi..." : `Verifikasi ${selected.size} Terpilih`}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function RequestRow({ row, checked, onCheck }: { row: SelfServiceRequest; checked: boolean; onCheck: (checked: boolean) => void }) {
  const type = requestTypeOption(row.type);
  const status = requestStatusOption(row.status);
  const dates =
    row.date_range.start === row.date_range.end
      ? formatDate(row.date_range.start)
      : `${formatDate(row.date_range.start)} – ${formatDate(row.date_range.end)}`;

  return (
    <TableRow>
      <TableCell>
        <Checkbox
          aria-label={`Pilih pengajuan ${row.employee.name}`}
          disabled={!canVerify(row.status)}
          checked={checked}
          onCheckedChange={(value) => onCheck(value === true)}
        />
      </TableCell>
      <TableCell>
        <p className="font-medium text-fg-heading">{row.employee.name}</p>
        <p className="typo-body-s text-fg-tertiary">
          {[row.employee.position_title, row.employee.work_group_name].filter(Boolean).join(" · ") || "-"}
        </p>
      </TableCell>
      <TableCell>
        <Badge variant={type.tone} dot={false}>
          {type.label}
        </Badge>
      </TableCell>
      <TableCell>
        <p>{row.summary}</p>
        <p className="typo-body-s text-fg-tertiary">
          {dates}
          {row.time_range && ` · ${row.time_range.start}–${row.time_range.end}`}
        </p>
      </TableCell>
      <TableCell>
        <p>{row.supervisor?.name ?? "-"}</p>
        <p className="typo-body-s text-fg-tertiary">
          {row.supervisor
            ? `${supervisorDecisionText(row.supervisor.decision)}${row.supervisor.decided_at ? ` ${formatDateTime(row.supervisor.decided_at)}` : ""}`
            : ""}
        </p>
      </TableCell>
      <TableCell>
        {row.attachment_label ? (
          <span className="inline-flex items-center gap-1 typo-body-s text-fg-secondary">
            <Paperclip className="size-3.5" />
            {row.attachment_label}
          </span>
        ) : (
          <span className="text-fg-tertiary">-</span>
        )}
      </TableCell>
      <TableCell>
        <Badge variant={status.tone}>{status.label}</Badge>
      </TableCell>
      <TableCell>
        <Button size="sm" variant={canVerify(row.status) ? "primary" : "outline"} asChild>
          <Link href={`${PENGAJUAN_URL}/${row.id}`}>{canVerify(row.status) ? "Tinjau" : "Lihat"}</Link>
        </Button>
      </TableCell>
    </TableRow>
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
