"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, CalendarCheck, CalendarDays, CheckCheck, ListChecks, Paperclip } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";

import { BulkActionBar } from "@/components/shared/BulkActionBar";
import { BulkConfirmDialog } from "@/components/shared/BulkConfirmDialog";
import { ServerDataTable, type ServerTableQuery } from "@/components/shared/data-table";
import { PageError } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { showBulkResult } from "@/lib/bulk-result";
import { daysBetween } from "@/lib/date";
import { ApiError } from "@/lib/http-client";

import type { RequestStatus, SelfServiceRequest, SelfServiceRequestFilter, SelfServiceRequestQuery } from "../domain/self-service-request";
import { attendanceCodeOf, canVerify } from "../domain/self-service-request-rules";
import { pengajuanModule } from "../pengajuan.factory";
import { toRequestQuery } from "./request-query";
import { createRequestTableConfig, type RequestFilterOptions } from "./request-table-config";
import { RequestTypeBadge } from "./RequestTypeBadge";

interface RequestsTableSectionProps {
  filter: SelfServiceRequestFilter;
  /** Tahap dari kartu Alur Approval (menggantikan saringan kolom Status) */
  flowStatus: RequestStatus | null;
  filterOptions: RequestFilterOptions;
  detailHref: (id: string) => string;
  /** Query terakhir (untuk tombol Ekspor di kepala halaman) */
  onQueryChange: (query: SelfServiceRequestQuery) => void;
  /** Dipanggil setelah verifikasi massal (ringkasan dimuat ulang) */
  onChanged: () => void;
}

/** Hari izin/cuti satu pengajuan: durasi server (hari kerja), atau hari kalender bila belum dikirim. Izin per jam = 0. */
function requestDays(request: SelfServiceRequest): number {
  if (request.duration) return request.duration.days;
  if (request.time_range) return 0;
  return daysBetween(request.date_range.start, request.date_range.end) + 1;
}

/** "Rab 11 – Jum 13 Nov 2026" */
function rangeText(request: SelfServiceRequest): string {
  const format = (date: string, withYear: boolean) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: withYear ? "numeric" : undefined });
  const { start, end } = request.date_range;
  return start === end ? format(start, true) : `${format(start, false)} – ${format(end, true)}`;
}

/**
 * TABEL APPROVAL IZIN/CUTI (18 kolom, dihalamankan server) + approval massal.
 *
 *   ┌ ServerDataTable (☐ + Karyawan tetap saat digeser) ────────────────────────────┐
 *   [2 pengajuan dipilih ×                                     [✓✓ Verifikasi 2 Terpilih]]
 *   -> dialog "Setujui 2 pengajuan terpilih?" (rekap, rincian, dampak, cek lampiran, catatan) -> toast hasil
 *
 * Hanya pengajuan Menunggu Verifikasi yang bisa dipilih.
 */
export function RequestsTableSection({ filter, flowStatus, filterOptions, detailHref, onQueryChange, onChanged }: RequestsTableSectionProps) {
  const [tableQuery, setTableQuery] = useState<ServerTableQuery | null>(null);
  const [picked, setPicked] = useState<Record<string, SelfServiceRequest>>({});
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const query = toRequestQuery(filter, tableQuery, flowStatus);
  const queryKey = JSON.stringify(query);
  const page = useLoad(() => (tableQuery ? pengajuanModule.repository.list(query) : Promise.resolve(null)), [queryKey, tableQuery !== null]);
  // Kepala halaman perlu query terakhir untuk tombol Ekspor.
  useEffect(() => {
    onQueryChange(JSON.parse(queryKey) as SelfServiceRequestQuery);
  }, [queryKey, onQueryChange]);
  const rows = page.data?.items ?? [];
  const config = useMemo(() => createRequestTableConfig(filterOptions, detailHref), [filterOptions, detailHref]);

  const selected = Object.values(picked);
  function changeSelection(ids: string[]) {
    setPicked((previous) =>
      Object.fromEntries(
        ids
          .map((id) => [id, previous[id] ?? rows.find((request) => request.id === id)] as const)
          .filter((entry): entry is readonly [string, SelfServiceRequest] => entry[1] !== undefined),
      ),
    );
  }

  const totalDays = selected.reduce((sum, request) => sum + requestDays(request), 0);
  const employees = new Set(selected.map((request) => request.employee.id)).size;
  const withAttachment = selected.filter((request) => request.attachments_count > 0);
  const year = filter.date_from.slice(0, 4);

  async function approve(note: string) {
    setBusy(true);
    const nameOf = (id: string) => picked[id]?.employee.name ?? id;
    try {
      const result = await pengajuanModule.repository.verifyBulk(Object.keys(picked), note);
      showBulkResult({
        succeeded: result.approved.length,
        failed: result.failed.map((item) => ({ id: item.id, label: nameOf(item.id), message: item.message })),
        noun: "pengajuan",
        verb: "disetujui",
      });
      setConfirming(false);
      setPicked({});
      page.reload();
      onChanged();
    } catch (error) {
      showBulkResult({
        succeeded: 0,
        failed: [{ id: "-", label: "Server", message: error instanceof ApiError ? error.message : "Terjadi kesalahan." }],
        noun: "pengajuan",
        verb: "disetujui",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <p className="typo-body-s text-fg-tertiary">
            Pengajuan dari aplikasi mobile: disetujui atasan → diverifikasi admin → mengisi kehadiran. Saring jenis dan status lewat
            ikon corong di judul kolom.
          </p>
          {page.error && <PageError message={page.error} />}
          <ServerDataTable
            config={config}
            rows={rows}
            rowCount={page.data?.meta.total ?? 0}
            onQueryChange={setTableQuery}
            loading={page.loading || page.refreshing}
            selection={{
              selectedIds: Object.keys(picked),
              onChange: changeSelection,
              canSelect: (id) => {
                const request = rows.find((item) => item.id === id) ?? picked[id];
                return request ? canVerify(request.status) : false;
              },
            }}
          />
        </CardContent>
      </Card>

      <BulkActionBar count={selected.length} noun="pengajuan" onClear={() => setPicked({})}>
        <Button size="sm" onClick={() => setConfirming(true)}>
          <CheckCheck />
          Verifikasi {selected.length} Terpilih
        </Button>
      </BulkActionBar>

      <BulkConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        busy={busy}
        icon={ListChecks}
        title={`Setujui ${selected.length} pengajuan terpilih?`}
        description="Periksa rekap singkat di bawah. Setelah disetujui, kehadiran karyawan langsung terisi."
        stats={[
          { value: selected.length, label: "Pengajuan" },
          { value: employees, label: "Karyawan" },
          { value: `${totalDays} hari`, label: "Hari Izin/Cuti" },
        ]}
        details={
          <ul className="divide-y divide-border">
            {selected.map((request) => {
              const days = requestDays(request);
              const code = attendanceCodeOf(request);
              return (
                <li key={request.id} className="flex items-start justify-between gap-3 px-3 py-2.5">
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="typo-body-m">
                      <span className="text-fg-link">{request.employee.name}</span>
                      {request.employee.work_group_name && <span className="typo-body-s text-fg-tertiary"> {request.employee.work_group_name}</span>}
                    </p>
                    <p className="flex flex-wrap items-center gap-2 typo-body-s text-fg-secondary">
                      <RequestTypeBadge type={request.type} />
                      {request.summary} · {rangeText(request)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right typo-body-s">
                    <p className="typo-label-m text-fg-heading">{days > 0 ? `${days} hari` : (request.duration?.hours ? `${request.duration.hours} jam` : "-")}</p>
                    {code && days > 0 && (
                      <p className="text-fg-tertiary">
                        kode {code} × {days} hari
                      </p>
                    )}
                    {request.attachments_count > 0 && (
                      <p className="flex items-center justify-end gap-1 text-fg-link">
                        <Paperclip className="size-3" />
                        {request.attachment_label ?? `${request.attachments_count} berkas`}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        }
        impacts={[
          { icon: CalendarCheck, text: "Rekap Daftar Hadir: kode kehadiran tiap pengajuan terisi otomatis pada tanggalnya." },
          { icon: CalendarDays, text: `Rekap Izin & Cuti tahun ${year} bertambah ${totalDays} hari.` },
          { icon: Bell, text: "Karyawan dan atasannya menerima notifikasi di aplikasi." },
        ]}
        warning={
          withAttachment.length > 0
            ? `${withAttachment.length === selected.length ? "Semua" : withAttachment.length} pengajuan punya lampiran. Pastikan lampiran sudah diperiksa sebelum menyetujui.`
            : undefined
        }
        checkLabel={withAttachment.length > 0 ? "Saya sudah memeriksa lampiran dan rincian pengajuan di atas" : undefined}
        notePlaceholder="Opsional. Cth. Disetujui, harap serahkan surat dokter asli ke admin regu."
        confirmLabel={`Setujui ${selected.length} Pengajuan`}
        confirmIcon={CheckCheck}
        onConfirm={approve}
      />
    </section>
  );
}
