"use client";

import { useState } from "react";
import { CalendarDays, Download, RotateCcw } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { Input } from "@mestakara/ui/input";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";
import { cn } from "cn";

import { TableBusyOverlay } from "@/components/shared/data-table";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { ApiError } from "@/lib/http-client";

import type { PayrollHistory, PayrollHistoryItem } from "../../domain/payroll-history";
import { daftarUpahModule } from "../../daftar-upah.factory";
import { hoursText, monthName, number, rupiah } from "./payroll-format";

export interface MonthRange {
  from: string;
  to: string;
}

interface PayrollPeriodsCardProps {
  employeeId: string;
  employeeName: string;
  range: MonthRange;
  defaultRange: MonthRange;
  onRangeChange: (range: MonthRange) => void;
  history: PayrollHistory | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  onOpenPeriod: (item: PayrollHistoryItem) => void;
}

/** Selisih bulan inklusif, mis. 2026-05..2026-11 = 7. */
function monthCount(range: MonthRange): number {
  const months = (period: string) => Number(period.slice(0, 4)) * 12 + Number(period.slice(5, 7));
  return months(range.to) - months(range.from) + 1;
}

/**
 * DAFTAR UPAH PER PERIODE (desain v2):
 *
 *   📅 Periode [Mei 2026] – [Nov 2026]                                 ↺ 6 Bulan Terakhir  [⤓ Ekspor]
 *   [Total Diterima] [Rata-rata per Bulan] [Total Lembur] [Total Potongan] [Hari Kerja (K)]
 *   Periode | K | Gaji Upah | Lembur | Tunjangan | Uang Makan | Jumlah | Potongan | Diterima | Status | [Lihat Rincian]
 *
 * Maks. 24 bulan (server). Bulan yang belum dikunci = Draf, angka "estimasi".
 */
export function PayrollPeriodsCard({
  employeeId,
  employeeName,
  range,
  defaultRange,
  onRangeChange,
  history,
  loading,
  refreshing,
  error,
  onOpenPeriod,
}: PayrollPeriodsCardProps) {
  const [exporting, setExporting] = useState(false);
  const tooLong = monthCount(range) > 24;

  function change(next: MonthRange) {
    if (!next.from || !next.to) return;
    onRangeChange(next.from > next.to ? { from: next.to, to: next.from } : next);
  }

  async function exportExcel() {
    setExporting(true);
    try {
      const fileName = await daftarUpahModule.historyRepository.exportExcel(employeeId, range.from, range.to, `Riwayat Upah ${employeeName} ${range.from} sd ${range.to}.xlsx`);
      toast.success("Ekspor berhasil", { description: fileName });
    } catch (caught) {
      toast.error("Ekspor gagal", { description: caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi." });
    } finally {
      setExporting(false);
    }
  }

  const summary = history?.summary;
  const locked = history?.items.filter((item) => item.status === "locked") ?? [];
  const workDays = history?.items[0]?.work_days;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daftar Upah per Periode</CardTitle>
        <CardDescription>Pilih bulan awal dan bulan akhir. Klik Lihat Rincian untuk melihat komponen upah pada periode itu.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-2 typo-label-m text-fg-brand">
            <CalendarDays className="size-4" />
            Periode
          </span>
          <Input type="month" aria-label="Bulan awal" value={range.from} onChange={(event) => change({ ...range, from: event.target.value })} className="w-44" />
          <span className="text-fg-tertiary" aria-hidden>
            –
          </span>
          <Input type="month" aria-label="Bulan akhir" value={range.to} onChange={(event) => change({ ...range, to: event.target.value })} className="w-44" />
          {refreshing && <Spinner className="size-4 text-fg-tertiary" />}
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            disabled={range.from === defaultRange.from && range.to === defaultRange.to}
            onClick={() => onRangeChange(defaultRange)}
          >
            <RotateCcw />
            6 Bulan Terakhir
          </Button>
          <Button variant="outline" size="sm" onClick={exportExcel} disabled={exporting || tooLong}>
            <Download />
            {exporting ? "Mengekspor..." : "Ekspor"}
          </Button>
        </div>
        {tooLong && <p className="typo-body-s text-fg-danger">Rentang maksimal 24 bulan.</p>}

        {loading && <PageLoading label="Memuat riwayat upah..." />}
        {error && <PageError message={error} />}
        {history && summary && (
          <>
            <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
              <Stat label="Total Diterima" value={rupiah(summary.total_net_pay)} note={`${locked.length} periode dikunci`} tone="text-fg-success" />
              <Stat label="Rata-rata per Bulan" value={rupiah(summary.average_net_pay)} note="upah bersih" />
              <Stat
                label="Total Lembur"
                value={rupiah(summary.total_overtime_pay)}
                note={summary.total_overtime_minutes != null ? `${hoursText(summary.total_overtime_minutes)} lembur` : "lembur reguler & DW"}
                tone="text-fg-link"
              />
              <Stat label="Total Potongan" value={rupiah(summary.total_deductions)} note="BPJS, PPh 21, dan potongan unit" tone="text-fg-danger" />
              <Stat
                label="Hari Kerja (K)"
                value={summary.total_present_days != null ? `${summary.total_present_days} hari` : "-"}
                note={workDays ? `dari HKE ${workDays} per bulan` : "hari hadir"}
              />
            </div>

            <div className="relative">
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table className="min-w-[64rem]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Periode</TableHead>
                      <TableHead className="text-right">K</TableHead>
                      <TableHead className="text-right">Gaji Upah</TableHead>
                      <TableHead className="text-right">Lembur</TableHead>
                      <TableHead className="text-right">Tunjangan</TableHead>
                      <TableHead className="text-right">Uang Makan</TableHead>
                      <TableHead className="text-right">Jumlah</TableHead>
                      <TableHead className="text-right">Potongan</TableHead>
                      <TableHead className="text-right">Diterima</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={11} className="py-8 text-center typo-body-s text-fg-tertiary">
                          Belum ada data upah pada rentang ini.
                        </TableCell>
                      </TableRow>
                    ) : (
                      history.items.map((item) => <PeriodRow key={item.period} item={item} onOpen={onOpenPeriod} />)
                    )}
                  </TableBody>
                </Table>
              </div>
              <TableBusyOverlay show={refreshing} />
            </div>
            <p className="typo-body-s text-fg-tertiary">
              Menampilkan {history.items.length} periode · {monthName(range.from)} – {monthName(range.to)}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value, note, tone = "text-fg-heading" }: { label: string; value: string; note: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="typo-body-s text-fg-tertiary">{label}</p>
      <p className={cn("typo-h3 tabular-nums", tone)}>{value}</p>
      <p className="typo-body-s text-fg-tertiary">{note}</p>
    </div>
  );
}

function PeriodRow({ item, onOpen }: { item: PayrollHistoryItem; onOpen: (item: PayrollHistoryItem) => void }) {
  const draft = item.status === "draft";
  return (
    <TableRow>
      <TableCell className="whitespace-nowrap">
        <button type="button" className="text-fg-link hover:underline" onClick={() => onOpen(item)}>
          {monthName(item.period)}
        </button>
      </TableCell>
      <TableCell className="text-right tabular-nums">{item.present_days}</TableCell>
      <TableCell className="text-right tabular-nums">{number(item.base_pay)}</TableCell>
      <TableCell className="text-right tabular-nums">
        <p>{number(item.overtime_pay)}</p>
        {item.overtime_minutes ? <p className="typo-body-s text-fg-tertiary">{hoursText(item.overtime_minutes)}</p> : null}
      </TableCell>
      <TableCell className="text-right tabular-nums">{number(item.allowance)}</TableCell>
      <TableCell className="text-right tabular-nums">{number(item.meal_allowance)}</TableCell>
      <TableCell className="text-right tabular-nums">{number(item.gross_pay)}</TableCell>
      <TableCell className="text-right tabular-nums text-fg-danger">{item.deductions ? `−${item.deductions.toLocaleString("id-ID")}` : "-"}</TableCell>
      <TableCell className="text-right tabular-nums">
        <p className={draft ? "text-fg-tertiary" : "typo-label-m text-fg-link"}>{number(item.net_pay)}</p>
        {draft && <p className="typo-body-s text-fg-tertiary">estimasi</p>}
      </TableCell>
      <TableCell>
        <Badge variant={draft ? "warning" : "success"}>{draft ? "Draf" : "Dikunci"}</Badge>
      </TableCell>
      <TableCell className="text-right">
        <Button size="sm" variant="outline" onClick={() => onOpen(item)}>
          Lihat Rincian
        </Button>
      </TableCell>
    </TableRow>
  );
}
